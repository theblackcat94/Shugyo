import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const practiceSchema = z.object({
  title: z.string().min(1).max(120),
  scheduleType: z.enum(["daily", "weekdays", "times_per_week"]),
  scheduleDays: z.array(z.number().int().min(0).max(6)).optional(),
  timesPerWeek: z.number().int().min(1).max(7).optional(),
});

const batchSchema = z.object({
  practices: z.array(practiceSchema).min(1).max(12),
});

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in first." }, { status: 401 });
  }

  const practices = await prisma.dailyPractice.findMany({
    where: { userId: user.id },
    orderBy: { sortOrder: "asc" },
  });

  return Response.json({ practices });
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in first." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = batchSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Add at least one practice with a schedule." }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.dailyPractice.deleteMany({ where: { userId: user.id } }),
    prisma.dailyPractice.createMany({
      data: parsed.data.practices.map((practice, index) => ({
        userId: user.id,
        title: practice.title.trim(),
        scheduleType: practice.scheduleType,
        scheduleDays:
          practice.scheduleType === "weekdays" ? (practice.scheduleDays ?? []).sort((a, b) => a - b).join(",") : null,
        timesPerWeek: practice.scheduleType === "times_per_week" ? practice.timesPerWeek ?? 3 : null,
        sortOrder: index,
      })),
    }),
  ]);

  const practices = await prisma.dailyPractice.findMany({
    where: { userId: user.id },
    orderBy: { sortOrder: "asc" },
  });

  return Response.json({ practices });
}
