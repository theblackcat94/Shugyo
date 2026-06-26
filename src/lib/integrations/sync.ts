import { prisma } from "@/lib/prisma";
import { decryptToken, encryptToken } from "./crypto";
import { upsertCanonicalActivity } from "./dedupe";
import { stableHash } from "./hash";
import { getProvider } from "./providers";
import { ActivityProviderId, NormalizedActivity } from "./types";

function compatibilityIntensity(load?: number) {
  if (!load) {
    return "steady";
  }

  if (load >= 80) {
    return "hard";
  }

  if (load >= 45) {
    return "moderate";
  }

  return "easy";
}

export async function ensureFreshAccessToken(accountId: string) {
  const account = await prisma.connectedAccount.findUnique({ where: { id: accountId } });

  if (!account || !account.encryptedAccessToken) {
    throw new Error("Connected account is missing access credentials.");
  }

  const provider = getProvider(account.provider as ActivityProviderId);
  const currentAccessToken = decryptToken(account.encryptedAccessToken);

  if (!account.expiresAt || account.expiresAt.getTime() > Date.now() + 60_000 || !account.encryptedRefreshToken) {
    return currentAccessToken;
  }

  const refreshed = await provider.refreshToken(decryptToken(account.encryptedRefreshToken));

  await prisma.connectedAccount.update({
    where: { id: account.id },
    data: {
      encryptedAccessToken: encryptToken(refreshed.accessToken),
      encryptedRefreshToken: refreshed.refreshToken ? encryptToken(refreshed.refreshToken) : account.encryptedRefreshToken,
      expiresAt: refreshed.expiresAt,
      scopes: refreshed.scopes?.join(" "),
      connectionHealth: "ready",
    },
  });

  return refreshed.accessToken;
}

export async function importActivity(userId: string, providerId: ActivityProviderId, activity: NormalizedActivity, connectedAccountId?: string | null) {
  const providerHash = stableHash(activity.raw);
  const source = await prisma.activitySource.upsert({
    where: {
      provider_providerActivityId: {
        provider: providerId,
        providerActivityId: activity.providerActivityId,
      },
    },
    create: {
      userId,
      connectedAccountId,
      provider: providerId,
      providerActivityId: activity.providerActivityId,
      providerHash,
      externalId: activity.externalId,
      startTime: activity.startTime,
      endTime: activity.endTime,
      sport: activity.sport,
      distanceMeters: activity.distanceMeters,
      durationSeconds: activity.durationSeconds,
      movingSeconds: activity.movingSeconds,
      elapsedSeconds: activity.elapsedSeconds,
      elevationGainMeters: activity.elevationGainMeters,
      avgHr: activity.avgHr,
      maxHr: activity.maxHr,
      avgPower: activity.avgPower,
      avgCadence: activity.avgCadence,
      calories: activity.calories,
      trainingLoad: activity.trainingLoad,
      gpsPolyline: activity.gpsPolyline,
      rawJson: JSON.stringify(activity.raw),
    },
    update: {
      connectedAccountId,
      providerHash,
      externalId: activity.externalId,
      startTime: activity.startTime,
      endTime: activity.endTime,
      sport: activity.sport,
      distanceMeters: activity.distanceMeters,
      durationSeconds: activity.durationSeconds,
      movingSeconds: activity.movingSeconds,
      elapsedSeconds: activity.elapsedSeconds,
      elevationGainMeters: activity.elevationGainMeters,
      avgHr: activity.avgHr,
      maxHr: activity.maxHr,
      avgPower: activity.avgPower,
      avgCadence: activity.avgCadence,
      calories: activity.calories,
      trainingLoad: activity.trainingLoad,
      gpsPolyline: activity.gpsPolyline,
      rawJson: JSON.stringify(activity.raw),
    },
  });

  const canonical = await upsertCanonicalActivity(userId, source.id, activity);
  const loadScore = Math.round(canonical.trainingLoad ?? ((canonical.durationSeconds ?? 0) / 60));

  await prisma.activity.upsert({
    where: { id: canonical.id },
    create: {
      id: canonical.id,
      userId,
      sport: canonical.sport,
      title: `${canonical.sport} practice`,
      startedAt: canonical.startTime,
      durationMin: Math.max(1, Math.round((canonical.durationSeconds ?? 0) / 60)),
      intensity: compatibilityIntensity(canonical.trainingLoad ?? undefined),
      loadScore,
      distanceKm: canonical.distanceMeters ? canonical.distanceMeters / 1000 : null,
      source: "canonical",
      notes: "Canonical activity merged from connected training sources.",
    },
    update: {
      sport: canonical.sport,
      startedAt: canonical.startTime,
      durationMin: Math.max(1, Math.round((canonical.durationSeconds ?? 0) / 60)),
      intensity: compatibilityIntensity(canonical.trainingLoad ?? undefined),
      loadScore,
      distanceKm: canonical.distanceMeters ? canonical.distanceMeters / 1000 : null,
      source: "canonical",
    },
  });

  return canonical;
}

export async function runActivitySync(accountId: string, mode: "historical" | "incremental" = "incremental") {
  const account = await prisma.connectedAccount.findUnique({ where: { id: accountId } });

  if (!account) {
    throw new Error("Connected account not found.");
  }

  const providerId = account.provider as ActivityProviderId;
  const provider = getProvider(providerId);
  const job = await prisma.syncJob.create({
    data: {
      userId: account.userId,
      connectedAccountId: account.id,
      provider: account.provider,
      type: mode === "historical" ? "historical-import" : "activity-sync",
      status: "running",
      startedAt: new Date(),
    },
  });

  try {
    const accessToken = await ensureFreshAccessToken(account.id);
    const activities = await provider.fetchActivities(accessToken, mode === "incremental" ? account.lastSyncAt ?? undefined : undefined);

    await prisma.connectedAccount.update({
      where: { id: account.id },
      data: {
        historicalSyncTotal: mode === "historical" ? activities.length : account.historicalSyncTotal,
        connectionHealth: "syncing",
      },
    });

    let imported = 0;
    for (const activity of activities) {
      await importActivity(account.userId, providerId, activity, account.id);
      imported += 1;

      await prisma.connectedAccount.update({
        where: { id: account.id },
        data: { historicalSyncImported: { increment: 1 } },
      });
    }

    await prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: "completed",
        total: activities.length,
        imported,
        finishedAt: new Date(),
      },
    });

    await prisma.connectedAccount.update({
      where: { id: account.id },
      data: {
        status: "connected",
        connectionHealth: "ready",
        lastSyncAt: new Date(),
        lastImportAt: new Date(),
      },
    });

    return { imported, total: activities.length };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Activity sync failed.";
    await prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: "failed",
        error: message,
        finishedAt: new Date(),
      },
    });
    await prisma.connectedAccount.update({
      where: { id: account.id },
      data: { connectionHealth: "needs_attention" },
    });
    throw error;
  }
}

export async function createConnectedAccount(input: {
  userId: string;
  provider: ActivityProviderId;
  providerUserId?: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scopes?: string[];
}) {
  return prisma.connectedAccount.upsert({
    where: {
      userId_provider: {
        userId: input.userId,
        provider: input.provider,
      },
    },
    create: {
      userId: input.userId,
      provider: input.provider,
      providerUserId: input.providerUserId,
      encryptedAccessToken: encryptToken(input.accessToken),
      encryptedRefreshToken: input.refreshToken ? encryptToken(input.refreshToken) : undefined,
      expiresAt: input.expiresAt,
      scopes: input.scopes?.join(" "),
      status: "connected",
      connectionHealth: "ready",
    },
    update: {
      providerUserId: input.providerUserId,
      encryptedAccessToken: encryptToken(input.accessToken),
      encryptedRefreshToken: input.refreshToken ? encryptToken(input.refreshToken) : undefined,
      expiresAt: input.expiresAt,
      scopes: input.scopes?.join(" "),
      status: "connected",
      connectionHealth: "ready",
    },
  });
}
