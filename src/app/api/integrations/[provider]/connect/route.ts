import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/current-user";
import { createOAuthState } from "@/lib/integrations/oauth-state";
import { getProvider } from "@/lib/integrations/providers";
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

  const provider = getProvider(providerParam);

  if (!provider.configured()) {
    return NextResponse.redirect(new URL(`/settings?integration=${provider.id}&status=not_configured`, request.url));
  }

  const state = await createOAuthState(user.id, provider.id);
  const redirectUri = new URL(`/api/integrations/${provider.id}/callback`, request.url).toString();

  return NextResponse.redirect(provider.authorizationUrl(state, redirectUri));
}
