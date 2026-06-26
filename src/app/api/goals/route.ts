import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const goalSchema = z.object({
  title: z.string().min(1),
  target: z.string().min(1),
  deadline: z.string().datetime(),
  priority: z.number().int().min(1).max(3).default(2),
  constraints: z.string().optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in before setting a pursuit." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = goalSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid goal payload." }, { status: 400 });
  }

  const goal = await prisma.goal.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      target: parsed.data.target,
      deadline: new Date(parsed.data.deadline),
      priority: parsed.data.priority,
      constraints: parsed.data.constraints,
    },
  });

  return Response.json({ goal }, { status: 201 });
}
