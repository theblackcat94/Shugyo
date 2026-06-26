import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const blockSchema = z.object({
  label: z.string().min(1).max(120),
  sport: z.string().min(1).max(40),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  notes: z.string().max(500).optional(),
});

const batchSchema = z.object({
  blocks: z.array(blockSchema).max(12),
});

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in first." }, { status: 401 });
  }

  const blocks = await prisma.lockedTimeBlock.findMany({
    where: { userId: user.id },
    orderBy: { sortOrder: "asc" },
  });

  return Response.json({ blocks });
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in first." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = batchSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Check each locked block has a label, day, and valid times." }, { status: 400 });
  }

  for (const block of parsed.data.blocks) {
    if (block.startTime >= block.endTime) {
      return Response.json({ error: "Each block end time must be after the start time." }, { status: 400 });
    }
  }

  await prisma.$transaction([
    prisma.lockedTimeBlock.deleteMany({ where: { userId: user.id } }),
    prisma.lockedTimeBlock.createMany({
      data: parsed.data.blocks.map((block, index) => ({
        userId: user.id,
        label: block.label.trim(),
        sport: block.sport,
        dayOfWeek: block.dayOfWeek,
        startTime: block.startTime,
        endTime: block.endTime,
        notes: block.notes?.trim() || null,
        sortOrder: index,
      })),
    }),
  ]);

  const blocks = await prisma.lockedTimeBlock.findMany({
    where: { userId: user.id },
    orderBy: { sortOrder: "asc" },
  });

  return Response.json({ blocks });
}
