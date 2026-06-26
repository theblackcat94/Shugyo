import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const friendSchema = z.object({
  receiverEmail: z.string().email(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in before inviting a companion." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = friendSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid friend request." }, { status: 400 });
  }

  const receiver = await prisma.user.findUnique({
    where: { email: parsed.data.receiverEmail },
  });

  if (!receiver) {
    return Response.json({ error: "No companion found with that email." }, { status: 404 });
  }

  if (receiver.id === user.id) {
    return Response.json({ error: "You cannot invite yourself." }, { status: 400 });
  }

  const friendship = await prisma.friendship.upsert({
    where: {
      requesterId_receiverId: {
        requesterId: user.id,
        receiverId: receiver.id,
      },
    },
    create: {
      requesterId: user.id,
      receiverId: receiver.id,
    },
    update: {},
  });

  return Response.json({ friendship }, { status: 201 });
}
