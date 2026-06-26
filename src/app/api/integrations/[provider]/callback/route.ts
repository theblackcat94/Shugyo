import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/current-user";
import { verifyOAuthState } from "@/lib/integrations/oauth-state";
import { getProvider } from "@/lib/integrations/providers";
import { createConnectedAccount, runActivitySync } from "@/lib/integrations/sync";
import { isActivityProviderId } from "@/lib/integrations/types";

type ProviderContext = { params: Promise<{ provider: string }> };

export async function GET(request: NextRequest, context: ProviderContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const { provider: providerParam } = await context.params;

  if (!isActivityProviderId(providerParam)) {
    return NextResponse.json({ error: "Unknown training source." }, { status: 404 });
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");

  if (!code || !state || !(await verifyOAuthState(state, providerParam, user.id))) {
    return NextResponse.redirect(new URL("/settings?status=oauth_state_failed", request.url));
  }

  const provider = getProvider(providerParam);
  const redirectUri = new URL(`/api/integrations/${provider.id}/callback`, request.url).toString();
  const tokens = await provider.exchangeCode(code, redirectUri);
  const account = await createConnectedAccount({
    userId: user.id,
    provider: provider.id,
    providerUserId: tokens.providerUserId,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: tokens.expiresAt,
    scopes: tokens.scopes,
  });

  runActivitySync(account.id, "historical").catch((error) => {
    console.error(`${provider.label} historical import failed`, error);
  });

  return NextResponse.redirect(new URL(`/settings?integration=${provider.id}&status=connected`, request.url));
}
