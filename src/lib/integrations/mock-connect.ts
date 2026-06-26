import { activities, sleepTrend } from "@/lib/mock-data";
import { createConnectedAccount, importActivity } from "@/lib/integrations/sync";
import { ActivityProviderId } from "@/lib/integrations/types";
import { prisma } from "@/lib/prisma";

const stravaActivities = [
  { sport: "Run", title: "Morning trail run", duration: 42, load: 35 },
  { sport: "Ride", title: "Recovery spin", duration: 55, load: 40 },
  { sport: "Run", title: "Tempo intervals", duration: 48, load: 62 },
];

export function isMockConnectedAccount(providerUserId?: string | null) {
  return Boolean(providerUserId?.endsWith(":mock"));
}

export async function runMockProviderConnect(userId: string, provider: ActivityProviderId) {
  const today = new Date();
  const startOfToday = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0));
  const mockUserId = `${userId}:mock`;

  const account = await createConnectedAccount({
    userId,
    provider,
    providerUserId: mockUserId,
    accessToken: "mock-access-token",
    refreshToken: "mock-refresh-token",
    scopes: provider === "garmin" ? ["activities", "wellness"] : ["read", "activity:read_all"],
  });

  if (provider === "garmin") {
    await prisma.garminConnection.upsert({
      where: { id: `${userId}:mock` },
      create: {
        id: `${userId}:mock`,
        userId,
        status: "mock",
        lastSyncAt: new Date(),
      },
      update: {
        status: "mock",
        lastSyncAt: new Date(),
      },
    });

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
  }

  await prisma.activitySource.deleteMany({
    where: {
      userId,
      provider,
      providerActivityId: { startsWith: `mock-${provider}-` },
    },
  });

  const sourceActivities = provider === "garmin" ? activities : stravaActivities;
  let imported = 0;

  for (const [index, activity] of sourceActivities.entries()) {
    const startedAt = new Date(startOfToday);
    startedAt.setUTCDate(startOfToday.getUTCDate() - (sourceActivities.length - 1 - index));
    startedAt.setUTCHours(6 + index, 0, 0, 0);
    const distanceMeters =
      activity.sport === "Ride"
        ? Math.round(activity.duration * 480)
        : activity.sport === "Run"
          ? Math.round(activity.duration * 160)
          : undefined;

    await importActivity(
      userId,
      provider,
      {
        provider,
        providerActivityId: `mock-${provider}-${index}`,
        externalId: `mock-${provider}-${index}`,
        startTime: startedAt,
        endTime: new Date(startedAt.getTime() + activity.duration * 60 * 1000),
        sport: activity.sport,
        distanceMeters,
        durationSeconds: activity.duration * 60,
        movingSeconds: activity.duration * 58,
        elapsedSeconds: activity.duration * 60,
        avgHr: 128 + index,
        maxHr: 158 + index,
        avgPower: activity.sport === "Ride" ? 205 + index * 4 : undefined,
        avgCadence: activity.sport === "Run" ? 166 + index : undefined,
        calories: Math.round(activity.duration * 9.5),
        trainingLoad: activity.load,
        raw: {
          activityId: `mock-${provider}-${index}`,
          activityType: activity.sport,
          startTimeLocal: startedAt.toISOString(),
          durationInSeconds: activity.duration * 60,
          distanceInMeters: distanceMeters,
          trainingLoad: activity.load,
        },
      },
      account.id,
    );
    imported += 1;
  }

  await prisma.connectedAccount.update({
    where: { id: account.id },
    data: {
      status: "connected",
      lastSyncAt: new Date(),
      lastImportAt: new Date(),
      historicalSyncTotal: sourceActivities.length,
      historicalSyncImported: imported,
      connectionHealth: "ready",
    },
  });

  return {
    status: "mock" as const,
    connected: true,
    imported,
    sleepRecords: provider === "garmin" ? sleepTrend.length : 0,
    activities: sourceActivities.length,
  };
}
