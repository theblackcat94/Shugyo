import { z } from "zod";
import { generateCoachingResponse, generateAndPersistWeeklyPlan } from "@/lib/ai";
import { getCurrentUser } from "@/lib/current-user";
import { CoachingMode } from "@/lib/coaching/prompts";
import { persistPlanRevision } from "@/lib/coaching/persist-plan";
import { buildContextBundle, loadContextUser } from "@/lib/coaching/context-bundle";
import { resolveOpenAiKey } from "@/lib/user-openai-key";

const coachingSchema = z.object({
  mode: z.enum([
    "weekly_plan",
    "session_reflection",
    "recovery_terrain",
    "monday_review",
    "ask_your_data",
    "misogi_preparation",
  ]),
  prompt: z.string().optional(),
  openAiKey: z.string().optional(),
  persist: z.boolean().optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in before asking the Path Guide." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = coachingSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid coaching request." }, { status: 400 });
  }

  const apiKey = resolveOpenAiKey(user.profile?.encryptedOpenAiKey, parsed.data.openAiKey);

  if (parsed.data.mode === "weekly_plan" && parsed.data.persist) {
    const result = await generateAndPersistWeeklyPlan(user.id, apiKey);
    return Response.json(result);
  }

  const result = await generateCoachingResponse({
    userId: user.id,
    mode: parsed.data.mode as CoachingMode,
    apiKey,
    userPrompt: parsed.data.prompt,
  });

  if (parsed.data.persist && parsed.data.mode === "monday_review") {
    const contextUser = await loadContextUser(user.id);
    if (contextUser) {
      const bundle = buildContextBundle(contextUser);
      await persistPlanRevision({
        userId: user.id,
        title: "Week reflection",
        prompt: JSON.stringify(bundle, null, 2),
        content: result.content,
        status: result.mode === "openai" ? "ACTIVE" : "DRAFT",
      });
    }
  }

  return Response.json(result);
}
