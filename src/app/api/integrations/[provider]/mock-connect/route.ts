import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/current-user";
import { runMockProviderConnect } from "@/lib/integrations/mock-connect";
import { getProvider } from "@/lib/integrations/providers";
import { isActivityProviderId } from "@/lib/integrations/types";

type ProviderContext = { params: Promise<{ provider: string }> };

export async function POST(_request: NextRequest, context: ProviderContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in before connecting training sources." }, { status: 401 });
  }

  const { provider: providerParam } = await context.params;

  if (!isActivityProviderId(providerParam)) {
    return NextResponse.json({ error: "Unknown training source." }, { status: 404 });
  }

  const provider = getProvider(providerParam);

  if (provider.configured()) {
    return NextResponse.json(
      { error: `${provider.label} OAuth is configured. Use the standard connect flow instead.` },
      { status: 400 },
    );
  }

  const result = await runMockProviderConnect(user.id, providerParam);
  return NextResponse.json(result);
}
