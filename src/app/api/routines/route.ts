import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const routineSchema = z.object({
  label: z.string().min(1),
  dayOfWeek: z.number().int().min(0).max(6),
  sport: z.string().min(1),
  intensity: z.string().min(1),
  startTime: z.string().optional(),
  avoidBefore: z.boolean().default(false),
  notes: z.string().optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in before adding a routine constraint." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = routineSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid routine constraint payload." }, { status: 400 });
  }

  const routine = await prisma.routineConstraint.create({
    data: {
      userId: user.id,
      ...parsed.data,
    },
  });

  return Response.json({ routine }, { status: 201 });
}
