import { formatPracticeSchedule } from "@/components/practices-editor";
import { formatLockedBlocksForAi } from "@/lib/locked-time-blocks";
import { prisma } from "@/lib/prisma";
import { assessRecovery, practiceCountInDays, sleepAverageHours } from "@/lib/metrics";
import { parseTrainingContext, structuredContextSummary } from "@/lib/training-context";

export type ContextUser = {
  id: string;
  name: string;
  profile?: {
    trainingPersona?: string | null;
    currentTraining?: string | null;
    trainingExperience?: string | null;
    weeklyAvailability?: string | null;
    injuries?: string | null;
    sleepContext?: string | null;
    nutritionContext?: string | null;
    workLifeContext?: string | null;
    values?: string | null;
    structuredContext?: string | null;
    zone2CeilingBpm?: number | null;
    thresholdHrBpm?: number | null;
    maxHrBpm?: number | null;
    thresholdPaceSecPerKm?: number | null;
    encryptedOpenAiKey?: string | null;
  } | null;
  misogi?: {
    title: string;
    why: string;
    deadline: Date;
    readiness: number;
    progress: number;
  } | null;
  sleepRecords: {
    date: Date;
    durationHours: number;
    hrvMs?: number | null;
    bodyBattery?: number | null;
    restingHr?: number | null;
  }[];
  activities: { startedAt: Date; sport: string; durationMin: number; intensity: string }[];
  meals: { eatenAt: Date; name: string; proteinG: number }[];
  dailyPractices?: {
    title: string;
    scheduleType: string;
    scheduleDays: string | null;
    timesPerWeek: number | null;
  }[];
  plans?: { content: string; createdAt: Date }[];
  lockedTimeBlocks?: {
    label: string;
    sport: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    notes: string | null;
  }[];
};

export async function loadContextUser(userId: string): Promise<ContextUser | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      misogi: true,
      sleepRecords: { orderBy: { date: "desc" }, take: 14 },
      activities: { orderBy: { startedAt: "desc" }, take: 20 },
      meals: { orderBy: { eatenAt: "desc" }, take: 14 },
      dailyPractices: { orderBy: { sortOrder: "asc" } },
      lockedTimeBlocks: { orderBy: { sortOrder: "asc" } },
      plans: { orderBy: { createdAt: "desc" }, take: 3 },
    },
  });
}

export function buildContextBundle(user: ContextUser) {
  const recovery = assessRecovery({
    sleepRecords: user.sleepRecords,
    practiceCount7d: practiceCountInDays(user.activities),
  });

  const sleepAvg = sleepAverageHours(user.sleepRecords);
  const recentTraining = user.activities.slice(0, 7).map(
    (activity) =>
      `${activity.startedAt.toISOString().slice(0, 10)}: ${activity.sport} (${activity.durationMin}m, ${activity.intensity})`,
  );

  const refinements = (user.dailyPractices ?? []).map(
    (practice) => `${practice.title} (${formatPracticeSchedule(practice)})`,
  );

  const structured = parseTrainingContext(user.profile?.structuredContext);
  const structuredSummary = structuredContextSummary(structured);
  const lockedBlocks = formatLockedBlocksForAi(
    (user.lockedTimeBlocks ?? []).map((block) => ({
      id: block.label,
      label: block.label,
      sport: block.sport,
      dayOfWeek: block.dayOfWeek,
      startTime: block.startTime,
      endTime: block.endTime,
      notes: block.notes ?? "",
    })),
  );

  const enduranceProfile = [
    user.profile?.zone2CeilingBpm ? `Zone 2 ceiling: ${user.profile.zone2CeilingBpm} bpm` : null,
    user.profile?.thresholdHrBpm ? `Threshold HR: ${user.profile.thresholdHrBpm} bpm` : null,
    user.profile?.maxHrBpm ? `Max HR: ${user.profile.maxHrBpm} bpm` : null,
    user.profile?.thresholdPaceSecPerKm
      ? `Threshold pace: ${Math.floor(user.profile.thresholdPaceSecPerKm / 60)}:${String(user.profile.thresholdPaceSecPerKm % 60).padStart(2, "0")}/km`
      : null,
  ].filter(Boolean);

  return {
    profile: {
      name: user.name,
      persona: user.profile?.trainingPersona,
      currentTraining: structuredSummary.currentTraining || user.profile?.currentTraining,
      experience: structuredSummary.experience || user.profile?.trainingExperience,
      availability: structuredSummary.availability || user.profile?.weeklyAvailability,
      injuries: structuredSummary.injuries || user.profile?.injuries,
      sleepContext: structuredSummary.sleep || user.profile?.sleepContext,
      nutritionContext: structuredSummary.nutrition || user.profile?.nutritionContext,
      workLife: structuredSummary.workLife || user.profile?.workLifeContext,
      values: structuredSummary.values || user.profile?.values,
      structured,
      enduranceProfile,
    },
    misogi: user.misogi
      ? {
          title: user.misogi.title,
          why: user.misogi.why,
          deadline: user.misogi.deadline.toISOString(),
          readiness: user.misogi.readiness,
          progress: user.misogi.progress,
        }
      : null,
    recovery: {
      terrain: recovery.terrain,
      narrative: recovery.narrative,
      sleepAvgHours: recovery.sleepAvgHours,
      hrvTrend: recovery.hrvTrend,
      practiceCount7d: recovery.practiceCount7d,
    },
    recentTraining,
    recentMeals: user.meals.slice(0, 7).map((meal) => `${meal.name} (${meal.proteinG}g protein)`),
    dailyRefinements: refinements,
    lockedTimeBlocks: lockedBlocks,
    priorPlans: (user.plans ?? []).map((plan) => ({
      createdAt: plan.createdAt.toISOString(),
      excerpt: plan.content.slice(0, 600),
    })),
  };
}

export function contextBundleToStrings(bundle: ReturnType<typeof buildContextBundle>) {
  return [
    bundle.profile.name ? `Name: ${bundle.profile.name}` : null,
    bundle.profile.persona ? `Training persona: ${bundle.profile.persona}` : null,
    bundle.profile.currentTraining ? `Current training: ${bundle.profile.currentTraining}` : null,
    bundle.profile.experience ? `Experience: ${bundle.profile.experience}` : null,
    bundle.profile.values ? `Becoming: ${bundle.profile.values}` : null,
    bundle.profile.availability ? `Availability: ${bundle.profile.availability}` : null,
    bundle.profile.injuries ? `Injuries/cautions: ${bundle.profile.injuries}` : null,
    bundle.profile.workLife ? `Work/life: ${bundle.profile.workLife}` : null,
    bundle.profile.sleepContext ? `Sleep context: ${bundle.profile.sleepContext}` : null,
    bundle.profile.nutritionContext ? `Nutrition context: ${bundle.profile.nutritionContext}` : null,
    bundle.misogi ? `Misogi: ${bundle.misogi.title} (${bundle.misogi.why})` : null,
    bundle.dailyRefinements.length ? `Daily refinements: ${bundle.dailyRefinements.join("; ")}` : null,
    bundle.lockedTimeBlocks.length ? `Hard-locked weekly commitments (never overlap): ${bundle.lockedTimeBlocks.join(" | ")}` : null,
    bundle.recovery.narrative,
    bundle.profile.enduranceProfile.length ? `Endurance markers: ${bundle.profile.enduranceProfile.join(", ")}` : null,
  ].filter(Boolean) as string[];
}

export function contextBundleToSignals(bundle: ReturnType<typeof buildContextBundle>) {
  return [
    bundle.recovery.sleepAvgHours != null ? `${bundle.recovery.sleepAvgHours.toFixed(1)}h average sleep (7d)` : null,
    bundle.recovery.practiceCount7d ? `${bundle.recovery.practiceCount7d} practices in the last 7 days` : null,
    bundle.recentMeals.length ? `${bundle.recentMeals.length} recent meals logged` : null,
    ...bundle.recentTraining.slice(0, 5),
  ].filter(Boolean) as string[];
}
