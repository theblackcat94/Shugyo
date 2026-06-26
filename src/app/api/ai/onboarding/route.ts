import { z } from "zod";
import { generateWeeklyPlan } from "@/lib/ai";
import {
  buildContextBundle,
  contextBundleToSignals,
  contextBundleToStrings,
  loadContextUser,
} from "@/lib/coaching/context-bundle";
import { persistPlanRevision } from "@/lib/coaching/persist-plan";
import { getCurrentUser } from "@/lib/current-user";
import { resolveOpenAiKey } from "@/lib/user-openai-key";

const onboardingAiSchema = z.object({
  openAiKey: z.string().optional(),
  hasGarmin: z.boolean().optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in before generating an adaptive guide." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = onboardingAiSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Check the onboarding fields and try again." }, { status: 400 });
  }

  const contextUser = await loadContextUser(user.id);

  if (!contextUser) {
    return Response.json({ error: "User not found." }, { status: 404 });
  }

  const bundle = buildContextBundle(contextUser);
  const goal = user.misogi?.title ?? "Build a steady daily practice";
  const deadline = user.misogi?.deadline?.toISOString() ?? "No fixed date";
  const constraints = [
    ...contextBundleToStrings(bundle),
    parsed.data.hasGarmin ? "User wants Garmin recovery and training signals integrated." : null,
  ].filter(Boolean) as string[];
  const recentSignals = contextBundleToSignals(bundle);
  const lifeContext = contextBundleToStrings(bundle);

  const apiKey = resolveOpenAiKey(user.profile?.encryptedOpenAiKey, parsed.data.openAiKey);

  const result = await generateWeeklyPlan(
    {
      goal,
      deadline,
      constraints,
      recentSignals,
      lifeContext,
    },
    apiKey,
  );

  await persistPlanRevision({
    userId: user.id,
    title: "Adaptive starter guide",
    weekStart: new Date(),
    prompt: JSON.stringify(bundle, null, 2),
    content: result.content,
    status: result.mode === "openai" ? "ACTIVE" : "DRAFT",
  });

  return Response.json(result);
}
