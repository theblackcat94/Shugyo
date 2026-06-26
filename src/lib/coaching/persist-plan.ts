import { prisma } from "@/lib/prisma";

export async function persistPlanRevision(input: {
  userId: string;
  title: string;
  prompt: string;
  content: string;
  status?: string;
  weekStart?: Date;
}) {
  const existing = await prisma.aiPlan.findFirst({
    where: { userId: input.userId },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    await prisma.aiPlanRevision.create({
      data: {
        planId: existing.id,
        prompt: existing.prompt,
        content: existing.content,
      },
    });

    return prisma.aiPlan.update({
      where: { id: existing.id },
      data: {
        title: input.title,
        prompt: input.prompt,
        content: input.content,
        status: input.status ?? "ACTIVE",
        weekStart: input.weekStart ?? new Date(),
      },
    });
  }

  return prisma.aiPlan.create({
    data: {
      userId: input.userId,
      title: input.title,
      weekStart: input.weekStart ?? new Date(),
      prompt: input.prompt,
      content: input.content,
      status: input.status ?? "ACTIVE",
    },
  });
}

export async function getLatestPlanRevision(planId: string) {
  return prisma.aiPlanRevision.findFirst({
    where: { planId },
    orderBy: { createdAt: "desc" },
  });
}
