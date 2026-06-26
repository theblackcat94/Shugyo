import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("practice_user")?.value;

  if (!userId) {
    return null;
  }

  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      misogi: true,
      plans: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      garminConnections: true,
      connectedAccounts: {
        orderBy: { provider: "asc" },
        include: {
          _count: {
            select: { activitySources: true },
          },
          syncJobs: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
      sleepRecords: {
        orderBy: { date: "desc" },
        take: 14,
      },
      activities: {
        orderBy: { startedAt: "desc" },
        take: 20,
      },
      meals: {
        orderBy: { eatenAt: "desc" },
        take: 20,
      },
      routines: true,
      dailyPractices: {
        orderBy: { sortOrder: "asc" },
      },
      lockedTimeBlocks: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });
}
