import OpenAI from "openai";
import { buildContextBundle, loadContextUser } from "@/lib/coaching/context-bundle";
import { coachingPrompt, CoachingMode } from "@/lib/coaching/prompts";
import { persistPlanRevision } from "@/lib/coaching/persist-plan";
import { extractTodayPractice } from "@/lib/plan-content";
import { prisma } from "@/lib/prisma";
import { assessRecovery, practiceCountInDays } from "@/lib/metrics";
import { resolveOpenAiKey } from "@/lib/user-openai-key";

function startOfDay(date = new Date()) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

function parseMorningPath(content: string) {
  const lines = content.split(/\r?\n/).map((line) => line.trim());
  const pick = (prefix: string) => lines.find((line) => line.toUpperCase().startsWith(prefix))?.slice(prefix.length).trim() ?? null;

  return {
    todayPractice: pick("TODAY:") ?? extractTodayPractice(content),
    why: pick("WHY:"),
    shifted: pick("SHIFTED:"),
    weekSkeleton: pick("WEEK:"),
  };
}

export async function runCoachingMode(input: {
  userId: string;
  mode: CoachingMode;
  apiKey?: string | null;
  userPrompt?: string;
  persist?: boolean;
}) {
  const user = await loadContextUser(input.userId);

  if (!user) {
    throw new Error("User not found.");
  }

  const bundle = buildContextBundle(user);
  const contextJson = JSON.stringify(bundle, null, 2);
  const apiKey = resolveOpenAiKey(user.profile?.encryptedOpenAiKey, input.apiKey);

  if (!apiKey) {
    return {
      mode: "fallback" as const,
      content: fallbackForMode(input.mode, bundle),
      warning: "No OpenAI key configured.",
    };
  }

  const client = new OpenAI({ apiKey });
  const response = await client.responses.create({
    model: "gpt-5-mini",
    input: [
      {
        role: "system",
        content: coachingPrompt(input.mode, contextJson, input.userPrompt),
      },
      {
        role: "user",
        content: input.userPrompt ?? `Generate ${input.mode.replaceAll("_", " ")}.`,
      },
    ],
  });

  const content = response.output_text;

  if (input.persist && input.mode === "weekly_plan") {
    await persistPlanRevision({
      userId: user.id,
      title: "Weekly practice guide",
      prompt: contextJson,
      content,
      status: "ACTIVE",
    });
  }

  if (input.persist && input.mode === "monday_review") {
    await persistPlanRevision({
      userId: user.id,
      title: "Week reflection",
      prompt: contextJson,
      content,
      status: "ACTIVE",
    });
  }

  return {
    mode: "openai" as const,
    content,
    warning: null,
  };
}

export async function generateMorningPathNote(userId: string, apiKey?: string | null) {
  const user = await loadContextUser(userId);

  if (!user) {
    throw new Error("User not found.");
  }

  const recovery = assessRecovery({
    sleepRecords: user.sleepRecords,
    practiceCount7d: practiceCountInDays(user.activities),
  });

  const latestPlan = user.plans?.[0];
  const originalPractice = latestPlan ? extractTodayPractice(latestPlan.content) : null;
  const result = await runCoachingMode({
    userId,
    mode: "morning_path",
    apiKey,
    userPrompt: originalPractice ? `Original plan for today: ${originalPractice}` : undefined,
  });

  const parsed = parseMorningPath(result.content);
  const today = startOfDay();

  await prisma.dailyPathNote.upsert({
    where: {
      userId_date: {
        userId,
        date: today,
      },
    },
    create: {
      userId,
      date: today,
      terrain: recovery.terrain,
      todayPractice: parsed.todayPractice ?? originalPractice ?? "Return to the practice with one honest session.",
      why: parsed.why,
      shifted: parsed.shifted,
      weekSkeleton: parsed.weekSkeleton,
      originalPractice,
    },
    update: {
      terrain: recovery.terrain,
      todayPractice: parsed.todayPractice ?? originalPractice ?? "Return to the practice with one honest session.",
      why: parsed.why,
      shifted: parsed.shifted,
      weekSkeleton: parsed.weekSkeleton,
      originalPractice,
    },
  });

  await prisma.aiQuote.create({
    data: {
      userId,
      state: recovery.quoteState,
      message: result.content.slice(0, 500),
    },
  });

  return { ...result, terrain: recovery.terrain, parsed };
}

function fallbackForMode(mode: CoachingMode, bundle: ReturnType<typeof buildContextBundle>) {
  if (mode === "morning_path") {
    return `TODAY: One honest practice aligned with recovery.\nWHY: ${bundle.recovery.narrative}\nSHIFTED: unchanged\nWEEK: Return to the practice each day; refine what matters on Sunday.`;
  }

  if (mode === "recovery_terrain") {
    return `CONTINUE WITH CARE\n${bundle.recovery.narrative}`;
  }

  return "Return to the practice. Protect recovery, refine one thing, and keep the horizon in view.";
}

export async function runNightlySyncForAllUsers() {
  const accounts = await prisma.connectedAccount.findMany({
    where: { status: "connected" },
    select: { id: true, userId: true, provider: true, providerUserId: true },
  });

  const { runActivitySync } = await import("@/lib/integrations/sync");
  const { runWellnessSync } = await import("@/lib/integrations/wellness");
  const { isMockConnectedAccount, runMockProviderConnect } = await import("@/lib/integrations/mock-connect");

  const results: { accountId: string; imported: number; wellness: number }[] = [];

  for (const account of accounts) {
    try {
      if (isMockConnectedAccount(account.providerUserId)) {
        const mock = await runMockProviderConnect(account.userId, account.provider as "garmin" | "strava");
        results.push({ accountId: account.id, imported: mock.imported, wellness: mock.sleepRecords });
        continue;
      }

      const activityResult = await runActivitySync(account.id, "incremental");
      let wellness = 0;

      if (account.provider === "garmin") {
        const wellnessResult = await runWellnessSync(account.id);
        wellness = wellnessResult.imported;
      }

      results.push({ accountId: account.id, imported: activityResult.imported, wellness });
    } catch {
      results.push({ accountId: account.id, imported: 0, wellness: 0 });
    }
  }

  return results;
}
