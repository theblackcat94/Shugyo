import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NormalizedActivity } from "./types";

const providerPriority: Record<string, number> = {
  garmin: 100,
  "apple-health": 90,
  whoop: 80,
  oura: 70,
  strava: 50,
};

function numberClose(a: number | null | undefined, b: number | null | undefined, percent: number) {
  if (!a || !b) {
    return false;
  }

  return Math.abs(a - b) / Math.max(a, b) <= percent;
}

function secondsApart(a: Date, b: Date) {
  return Math.abs(a.getTime() - b.getTime()) / 1000;
}

export function dedupeConfidence(source: NormalizedActivity, candidate: {
  startTime: Date;
  sport: string;
  distanceMeters: number | null;
  durationSeconds: number | null;
  avgHr: number | null;
}) {
  const sameSport = source.sport.toLowerCase() === candidate.sport.toLowerCase();
  const startDelta = secondsApart(source.startTime, candidate.startTime);
  const sameDay = source.startTime.toISOString().slice(0, 10) === candidate.startTime.toISOString().slice(0, 10);

  if (
    startDelta <= 60 &&
    numberClose(source.distanceMeters, candidate.distanceMeters, 0.01) &&
    numberClose(source.durationSeconds, candidate.durationSeconds, 0.02)
  ) {
    return 0.99;
  }

  if (
    sameDay &&
    sameSport &&
    numberClose(source.distanceMeters, candidate.distanceMeters, 0.02) &&
    numberClose(source.durationSeconds, candidate.durationSeconds, 0.03) &&
    (!source.avgHr || !candidate.avgHr || Math.abs(source.avgHr - candidate.avgHr) <= 5)
  ) {
    return 0.9;
  }

  if (numberClose(source.distanceMeters, candidate.distanceMeters, 0.03)) {
    return 0.45;
  }

  return 0;
}

function better<T>(current: T | null | undefined, incoming: T | null | undefined, incomingProvider: string, currentProvider?: string | null) {
  if (incoming === null || incoming === undefined || incoming === "") {
    return current ?? undefined;
  }

  if (current === null || current === undefined || current === "") {
    return incoming;
  }

  const incomingPriority = providerPriority[incomingProvider] ?? 0;
  const currentPriority = currentProvider ? providerPriority[currentProvider] ?? 0 : 0;
  return incomingPriority >= currentPriority ? incoming : current;
}

export async function findCanonicalMatch(userId: string, activity: NormalizedActivity) {
  const windowStart = new Date(activity.startTime.getTime() - 12 * 60 * 60 * 1000);
  const windowEnd = new Date(activity.startTime.getTime() + 12 * 60 * 60 * 1000);
  const candidates = await prisma.canonicalActivity.findMany({
    where: {
      userId,
      startTime: {
        gte: windowStart,
        lte: windowEnd,
      },
    },
    take: 20,
  });

  return candidates
    .map((candidate) => ({
      candidate,
      confidence: dedupeConfidence(activity, candidate),
    }))
    .sort((a, b) => b.confidence - a.confidence)[0];
}

export async function upsertCanonicalActivity(userId: string, sourceId: string, activity: NormalizedActivity) {
  const match = await findCanonicalMatch(userId, activity);

  if (!match || match.confidence < 0.85) {
    const canonical = await prisma.canonicalActivity.create({
      data: {
        userId,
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
        providerMetadata: JSON.stringify({ [activity.provider]: { sourceId } }),
      },
    });

    await prisma.activitySource.update({
      where: { id: sourceId },
      data: { canonicalActivityId: canonical.id },
    });

    return canonical;
  }

  const canonical = match.candidate;
  const metadata = canonical.providerMetadata ? JSON.parse(canonical.providerMetadata) as Record<string, unknown> : {};
  metadata[activity.provider] = { sourceId, confidence: match.confidence };

  const updated = await prisma.canonicalActivity.update({
    where: { id: canonical.id },
    data: {
      externalId: better(canonical.externalId, activity.externalId, activity.provider),
      endTime: better(canonical.endTime, activity.endTime, activity.provider),
      distanceMeters: better(canonical.distanceMeters, activity.distanceMeters, activity.provider),
      durationSeconds: better(canonical.durationSeconds, activity.durationSeconds, activity.provider),
      movingSeconds: better(canonical.movingSeconds, activity.movingSeconds, activity.provider),
      elapsedSeconds: better(canonical.elapsedSeconds, activity.elapsedSeconds, activity.provider),
      elevationGainMeters: better(canonical.elevationGainMeters, activity.elevationGainMeters, activity.provider),
      avgHr: better(canonical.avgHr, activity.avgHr, activity.provider),
      maxHr: better(canonical.maxHr, activity.maxHr, activity.provider),
      avgPower: better(canonical.avgPower, activity.avgPower, activity.provider),
      avgCadence: better(canonical.avgCadence, activity.avgCadence, activity.provider),
      calories: better(canonical.calories, activity.calories, activity.provider),
      trainingLoad: better(canonical.trainingLoad, activity.trainingLoad, activity.provider),
      gpsPolyline: better(canonical.gpsPolyline, activity.gpsPolyline, activity.provider),
      providerMetadata: JSON.stringify(metadata),
    } satisfies Prisma.CanonicalActivityUpdateInput,
  });

  await prisma.activitySource.update({
    where: { id: sourceId },
    data: { canonicalActivityId: updated.id },
  });

  return updated;
}
