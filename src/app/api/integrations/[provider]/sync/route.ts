import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { isMockConnectedAccount, runMockProviderConnect } from "@/lib/integrations/mock-connect";
import { runActivitySync } from "@/lib/integrations/sync";
import { runWellnessSync } from "@/lib/integrations/wellness";
import { isActivityProviderId } from "@/lib/integrations/types";

type ProviderContext = { params: Promise<{ provider: string }> };

export async function POST(_request: NextRequest, context: ProviderContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in before syncing training sources." }, { status: 401 });
  }

  const { provider: providerParam } = await context.params;

  if (!isActivityProviderId(providerParam)) {
    return NextResponse.json({ error: "Unknown training source." }, { status: 404 });
  }

  const account = await prisma.connectedAccount.findUnique({
    where: {
      userId_provider: {
        userId: user.id,
        provider: providerParam,
      },
    },
  });

  if (!account) {
    return NextResponse.json({ error: "Connect this training source before syncing." }, { status: 404 });
  }

  if (isMockConnectedAccount(account.providerUserId)) {
    const result = await runMockProviderConnect(user.id, providerParam);
    return NextResponse.json({ imported: result.imported, total: result.activities, wellness: result.sleepRecords });
  }

  const result = await runActivitySync(account.id, "incremental");
  let wellness = 0;

  if (providerParam === "garmin") {
    const wellnessResult = await runWellnessSync(account.id);
    wellness = wellnessResult.imported;
  }

  return NextResponse.json({ ...result, wellness });
}
