import { generateCoachingResponse, generateAndPersistWeeklyPlan } from "@/lib/ai";
import { buildContextBundle, loadContextUser } from "@/lib/coaching/context-bundle";
import { persistPlanRevision } from "@/lib/coaching/persist-plan";
import { getCurrentUser } from "@/lib/current-user";
import { resolveOpenAiKey } from "@/lib/user-openai-key";

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in before generating a practice guide." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const apiKey = resolveOpenAiKey(user.profile?.encryptedOpenAiKey, body?.openAiKey);
  const persist = body?.persist !== false;

  if (body?.mode === "monday_review") {
    const result = await generateCoachingResponse({
      userId: user.id,
      mode: "monday_review",
      apiKey,
    });

    if (persist) {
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

  const result = await generateAndPersistWeeklyPlan(user.id, apiKey);
  return Response.json(result);
}
