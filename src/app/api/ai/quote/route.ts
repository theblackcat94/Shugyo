import { adaptiveQuote, quoteForTerrain } from "@/lib/ai";
import { getCurrentUser } from "@/lib/current-user";
import { assessRecovery, practiceCountInDays } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";

const allowedStates = ["doing-well", "inactive", "underperforming", "under-recovered"] as const;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  const body = await request.json().catch(() => null);

  if (user) {
    const recovery = assessRecovery({
      sleepRecords: user.sleepRecords ?? [],
      practiceCount7d: practiceCountInDays(user.activities ?? []),
    });
    const message = quoteForTerrain(recovery.terrain);

    await prisma.aiQuote.create({
      data: {
        userId: user.id,
        state: recovery.quoteState,
        message,
      },
    });

    return Response.json({
      state: recovery.quoteState,
      terrain: recovery.terrain,
      message,
    });
  }

  const state = allowedStates.includes(body?.state) ? body.state : "doing-well";

  return Response.json({
    state,
    message: adaptiveQuote(state),
  });
}
