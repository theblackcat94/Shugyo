import OpenAI from "openai";
import { withGuidePersona } from "@/lib/ai-persona";
import {
  buildContextBundle,
  contextBundleToSignals,
  contextBundleToStrings,
  loadContextUser,
} from "@/lib/coaching/context-bundle";
import { coachingPrompt, CoachingMode } from "@/lib/coaching/prompts";
import { persistPlanRevision } from "@/lib/coaching/persist-plan";
import { RecoveryTerrain, terrainGuidance } from "@/lib/appcontext-gates";

export type PlanRequest = {
  goal: string;
  deadline: string;
  constraints: string[];
  recentSignals: string[];
  lifeContext?: string[];
};

const fallbackPlan = `Monday: Lower strength and mobility.
Tuesday: Easy aerobic work only. Keep legs fresh for the Wednesday ride.
Wednesday: Key cycling session. Fuel well and avoid extra intensity.
Thursday: Upper strength, core, and shoulder stability.
Friday: Recovery walk, early dinner, protected sleep.
Saturday: Long ride. Eat steadily and keep the first half controlled.
Sunday: Reset day. Review sleep, prep meals, and revise next week.`;

export async function generateWeeklyPlan(input: PlanRequest, apiKey = process.env.OPENAI_API_KEY) {
  if (!apiKey) {
    return {
      mode: "fallback" as const,
      content: fallbackPlan,
      warning: "OPENAI_API_KEY is not set, so a deterministic starter plan was returned.",
    };
  }

  const client = new OpenAI({ apiKey });
  const response = await client.responses.create({
    model: "gpt-5-mini",
    input: [
      {
        role: "system",
        content: withGuidePersona(
          "Create a concise, personalized weekly practice guide. Include one line per day (Monday through Sunday), a weekly refinement focus, Misogi preparation note, and brief cautions. Respect existing training, sleep, recovery, nutrition, life constraints, daily refinements, hard-locked weekly time blocks, and the annual horizon. Never schedule training that overlaps a hard-locked block.",
        ),
      },
      {
        role: "user",
        content: JSON.stringify(input),
      },
    ],
  });

  return {
    mode: "openai" as const,
    content: response.output_text,
    warning: null,
  };
}

export async function generateCoachingResponse(input: {
  userId: string;
  mode: CoachingMode;
  apiKey?: string | null;
  userPrompt?: string;
}) {
  const user = await loadContextUser(input.userId);

  if (!user) {
    throw new Error("User not found.");
  }

  const bundle = buildContextBundle(user);
  const contextJson = JSON.stringify(bundle, null, 2);
  const apiKey = input.apiKey ?? process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return {
      mode: "fallback" as const,
      content: adaptiveQuote(bundle.recovery.terrain === "return" ? "under-recovered" : "doing-well"),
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

  return {
    mode: "openai" as const,
    content: response.output_text,
    warning: null,
  };
}

export async function generateAndPersistWeeklyPlan(userId: string, apiKey?: string | null) {
  const user = await loadContextUser(userId);

  if (!user) {
    throw new Error("User not found.");
  }

  const bundle = buildContextBundle(user);
  const result = await generateWeeklyPlan(
    {
      goal: user.misogi?.title ?? "Build a steady daily practice",
      deadline: user.misogi?.deadline?.toISOString() ?? "No fixed date",
      constraints: contextBundleToStrings(bundle),
      recentSignals: contextBundleToSignals(bundle),
      lifeContext: contextBundleToStrings(bundle),
    },
    apiKey ?? undefined,
  );

  await persistPlanRevision({
    userId,
    title: "Weekly practice guide",
    prompt: JSON.stringify(bundle, null, 2),
    content: result.content,
    status: result.mode === "openai" ? "ACTIVE" : "DRAFT",
  });

  return result;
}

export function adaptiveQuote(state: "doing-well" | "inactive" | "underperforming" | "under-recovered") {
  const messages = {
    "doing-well": "Return to the practice. Discipline outlasts motivation.",
    inactive: "The path is waiting. Begin with one small practice.",
    underperforming: "Progress belongs to those who continue. Adjust, then return.",
    "under-recovered": "Recovery is part of the practice. Reflect, recover, return tomorrow.",
  };

  return messages[state];
}

export function quoteForTerrain(terrain: RecoveryTerrain) {
  const mapping: Record<RecoveryTerrain, "doing-well" | "inactive" | "underperforming" | "under-recovered"> = {
    steady: "doing-well",
    thin: "underperforming",
    return: "under-recovered",
  };

  return adaptiveQuote(mapping[terrain]);
}

export function terrainHeadline(terrain: RecoveryTerrain) {
  return terrainGuidance(terrain);
}
