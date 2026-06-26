import { sleepTrend } from "@/lib/mock-data";
import { prisma } from "@/lib/prisma";
import { ensureFreshAccessToken } from "@/lib/integrations/sync";
import { isMockConnectedAccount } from "@/lib/integrations/mock-connect";

export type NormalizedWellness = {
  date: Date;
  durationHours: number;
  deepHours: number;
  remHours: number;
  awakeMinutes: number;
  restingHr?: number;
  hrvMs?: number;
  bodyBattery?: number;
  source: string;
};

function toNumber(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function toDate(value: unknown) {
  if (!value) {
    return undefined;
  }

  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function normaliseWellnessRow(payload: unknown, source: string): NormalizedWellness | null {
  const row = payload as Record<string, unknown>;
  const date =
    toDate(row.calendarDate) ??
    toDate(row.date) ??
    (row.startTimeInSeconds ? new Date(Number(row.startTimeInSeconds) * 1000) : undefined);

  if (!date) {
    return null;
  }

  const durationSeconds = toNumber(row.durationInSeconds ?? row.sleepTimeSeconds ?? row.totalSleepSeconds);
  const durationHours = durationSeconds ? durationSeconds / 3600 : toNumber(row.sleepHours);

  if (!durationHours) {
    return null;
  }

  return {
    date,
    durationHours,
    deepHours: (toNumber(row.deepSleepSeconds ?? row.deepSleepDurationInSeconds) ?? durationHours * 3600 * 0.18) / 3600,
    remHours: (toNumber(row.remSleepSeconds ?? row.remSleepDurationInSeconds) ?? durationHours * 3600 * 0.22) / 3600,
    awakeMinutes: Math.round((toNumber(row.awakeSleepSeconds ?? row.awakeDurationInSeconds) ?? 900) / 60),
    restingHr: toNumber(row.restingHeartRateInBeatsPerMinute ?? row.restingHeartRate),
    hrvMs: toNumber((row.hrvStatus as { weeklyAvg?: unknown } | undefined)?.weeklyAvg ?? row.lastNightAvg ?? row.hrvAverage ?? row.hrv),
    bodyBattery: toNumber(row.bodyBatteryMostRecentValue ?? row.bodyBattery),
    source,
  };
}

async function fetchGarminWellness(accessToken: string, since?: Date): Promise<NormalizedWellness[]> {
  const wellnessUrl = process.env.GARMIN_WELLNESS_URL;

  if (!wellnessUrl) {
    return [];
  }

  const url = new URL(wellnessUrl);
  if (since) {
    url.searchParams.set("start", since.toISOString());
  }

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error("Garmin wellness fetch failed.");
  }

  const payload = await response.json();
  const rows: unknown[] = Array.isArray(payload) ? payload : Array.isArray((payload as { summaries?: unknown }).summaries) ? (payload as { summaries: unknown[] }).summaries : [];

  return rows
    .map((row: unknown) => normaliseWellnessRow(row, "garmin"))
    .filter((row): row is NormalizedWellness => row != null);
}

async function seedMockWellness(userId: string) {
  const today = new Date();
  const startOfToday = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0));

  await prisma.sleepRecord.deleteMany({ where: { userId, source: "garmin-mock" } });

  await prisma.sleepRecord.createMany({
    data: sleepTrend.map((item, index) => {
      const date = new Date(startOfToday);
      date.setUTCDate(startOfToday.getUTCDate() - (sleepTrend.length - 1 - index));

      return {
        userId,
        date,
        durationHours: item.hours,
        deepHours: Math.max(0.9, item.hours * 0.18),
        remHours: Math.max(1.1, item.hours * 0.22),
        awakeMinutes: Math.max(12, Math.round((100 - item.recovery) * 1.4)),
        restingHr: 52 + Math.round((100 - item.recovery) / 6),
        hrvMs: item.hrv,
        bodyBattery: item.recovery,
        source: "garmin-mock",
      };
    }),
  });

  return sleepTrend.length;
}

export async function upsertWellnessRecords(userId: string, records: NormalizedWellness[]) {
  let imported = 0;

  for (const record of records) {
    const dayStart = new Date(record.date);
    dayStart.setHours(0, 0, 0, 0);

    const existing = await prisma.sleepRecord.findFirst({
      where: {
        userId,
        date: dayStart,
        source: record.source,
      },
    });

    if (existing) {
      await prisma.sleepRecord.update({
        where: { id: existing.id },
        data: {
          durationHours: record.durationHours,
          deepHours: record.deepHours,
          remHours: record.remHours,
          awakeMinutes: record.awakeMinutes,
          restingHr: record.restingHr,
          hrvMs: record.hrvMs,
          bodyBattery: record.bodyBattery,
        },
      });
    } else {
      await prisma.sleepRecord.create({
        data: {
          userId,
          date: dayStart,
          durationHours: record.durationHours,
          deepHours: record.deepHours,
          remHours: record.remHours,
          awakeMinutes: record.awakeMinutes,
          restingHr: record.restingHr,
          hrvMs: record.hrvMs,
          bodyBattery: record.bodyBattery,
          source: record.source,
        },
      });
    }

    imported += 1;
  }

  return imported;
}

export async function runWellnessSync(accountId: string) {
  const account = await prisma.connectedAccount.findUnique({ where: { id: accountId } });

  if (!account) {
    throw new Error("Connected account not found.");
  }

  if (isMockConnectedAccount(account.providerUserId)) {
    const imported = await seedMockWellness(account.userId);
    return { imported, source: "mock" as const };
  }

  if (account.provider !== "garmin") {
    return { imported: 0, source: "none" as const };
  }

  const job = await prisma.syncJob.create({
    data: {
      userId: account.userId,
      connectedAccountId: account.id,
      provider: account.provider,
      type: "wellness-sync",
      status: "running",
      startedAt: new Date(),
    },
  });

  try {
    const accessToken = await ensureFreshAccessToken(account.id);
    const since = account.lastSyncAt ?? undefined;
    const records = await fetchGarminWellness(accessToken, since);
    const imported = await upsertWellnessRecords(account.userId, records);

    await prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: "completed",
        total: records.length,
        imported,
        finishedAt: new Date(),
      },
    });

    return { imported, source: "garmin" as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Wellness sync failed.";

    await prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: "failed",
        error: message,
        finishedAt: new Date(),
      },
    });

    throw error;
  }
}
