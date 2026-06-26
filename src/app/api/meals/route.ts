import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const mealSchema = z.object({
  name: z.string().min(1).max(120),
  calories: z.coerce.number().int().min(0).max(10000).default(0),
  proteinG: z.coerce.number().int().min(0).max(500).default(0),
  carbsG: z.coerce.number().int().min(0).max(1000).default(0),
  fatG: z.coerce.number().int().min(0).max(500).default(0),
  notes: z.string().max(500).optional(),
  eatenAt: z.string().datetime().optional(),
});

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in first." }, { status: 401 });
  }

  const meals = await prisma.meal.findMany({
    where: { userId: user.id },
    orderBy: { eatenAt: "desc" },
    take: 30,
  });

  return Response.json({ meals });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in before logging nourishment." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = mealSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Check the meal fields and try again." }, { status: 400 });
  }

  const meal = await prisma.meal.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      calories: parsed.data.calories,
      proteinG: parsed.data.proteinG,
      carbsG: parsed.data.carbsG,
      fatG: parsed.data.fatG,
      notes: parsed.data.notes,
      eatenAt: parsed.data.eatenAt ? new Date(parsed.data.eatenAt) : new Date(),
      source: "manual",
    },
  });

  return Response.json({ meal }, { status: 201 });
}
