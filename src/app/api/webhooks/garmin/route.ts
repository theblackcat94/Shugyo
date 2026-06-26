import { NextRequest, NextResponse } from "next/server";
import { stableHash } from "@/lib/integrations/hash";
import { getProvider } from "@/lib/integrations/providers";
import { ensureFreshAccessToken, importActivity } from "@/lib/integrations/sync";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => ({}));
  const eventId = String((payload as { eventId?: unknown; activityId?: unknown }).eventId ?? (payload as { eventId?: unknown; activityId?: unknown }).activityId ?? stableHash(payload));
  const payloadHash = stableHash(payload);

  const existing = await prisma.webhookEvent.findUnique({
    where: {
      provider_eventId: {
        provider: "garmin",
        eventId,
      },
    },
  });

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const event = await prisma.webhookEvent.create({
    data: {
      provider: "garmin",
      eventId,
      payloadHash,
      payload: JSON.stringify(payload),
    },
  });

  const providerUserId = (payload as { userId?: unknown; ownerId?: unknown }).userId ?? (payload as { userId?: unknown; ownerId?: unknown }).ownerId;
  const account = providerUserId
    ? await prisma.connectedAccount.findFirst({
        where: {
          provider: "garmin",
          providerUserId: String(providerUserId),
          status: "connected",
        },
      })
    : null;

  if (!account) {
    return NextResponse.json({ ok: true, status: "received" });
  }

  const ids = await getProvider("garmin").processWebhook(payload);
  const accessToken = await ensureFreshAccessToken(account.id);

  for (const id of ids) {
    const activity = await getProvider("garmin").fetchActivity(accessToken, id);
    if (activity) {
      await importActivity(account.userId, "garmin", activity, account.id);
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
