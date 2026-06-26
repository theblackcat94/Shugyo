import { NextRequest, NextResponse } from "next/server";
import { stableHash } from "@/lib/integrations/hash";
import { getProvider } from "@/lib/integrations/providers";
import { ensureFreshAccessToken, importActivity } from "@/lib/integrations/sync";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const verifyToken = process.env.STRAVA_WEBHOOK_VERIFY_TOKEN;
  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && token === verifyToken) {
    return NextResponse.json({ "hub.challenge": challenge });
  }

  return NextResponse.json({ error: "Webhook verification failed." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => ({}));
  const eventId = String(payload.event_time ?? Date.now()) + ":" + String(payload.object_id ?? stableHash(payload));
  const payloadHash = stableHash(payload);

  const existing = await prisma.webhookEvent.findUnique({
    where: {
      provider_eventId: {
        provider: "strava",
        eventId,
      },
    },
  });

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const event = await prisma.webhookEvent.create({
    data: {
      provider: "strava",
      eventId,
      payloadHash,
      payload: JSON.stringify(payload),
    },
  });

  const ownerId = payload.owner_id ? String(payload.owner_id) : undefined;
  const account = ownerId
    ? await prisma.connectedAccount.findFirst({
        where: {
          provider: "strava",
          providerUserId: ownerId,
          status: "connected",
        },
      })
    : null;

  if (!account) {
    return NextResponse.json({ ok: true, status: "received" });
  }

  const ids = await getProvider("strava").processWebhook(payload);
  const accessToken = await ensureFreshAccessToken(account.id);

  for (const id of ids) {
    const activity = await getProvider("strava").fetchActivity(accessToken, id);
    if (activity) {
      await importActivity(account.userId, "strava", activity, account.id);
    }
  }

  await prisma.webhookEvent.update({
    where: { id: event.id },
    data: {
      userId: account.userId,
      status: "processed",
      processedAt: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}
