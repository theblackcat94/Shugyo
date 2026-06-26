import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/current-user";
import { decryptToken } from "@/lib/integrations/crypto";
import { getProvider } from "@/lib/integrations/providers";
import { isActivityProviderId } from "@/lib/integrations/types";
import { prisma } from "@/lib/prisma";

type ProviderContext = { params: Promise<{ provider: string }> };

export async function POST(_request: NextRequest, context: ProviderContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in before disconnecting training sources." }, { status: 401 });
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
    return NextResponse.json({ ok: true });
  }

  if (account.encryptedAccessToken) {
    await getProvider(providerParam).disconnect(decryptToken(account.encryptedAccessToken));
  }

  await prisma.connectedAccount.update({
    where: { id: account.id },
    data: {
      status: "disconnected",
      connectionHealth: "disconnected",
      encryptedAccessToken: null,
      encryptedRefreshToken: null,
    },
  });

  return NextResponse.json({ ok: true });
}
