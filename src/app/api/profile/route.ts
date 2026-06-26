import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { parseDateOnly } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { parseTrainingContext, trainingContextToLegacyFields } from "@/lib/training-context";
import { encryptOpenAiKey } from "@/lib/user-openai-key";

const profileSchema = z.object({
  name: z.string().min(1).max(80),
  dateOfBirth: z.string().optional(),
  heightCm: z.coerce.number().int().min(100).max(260).optional(),
  weightKg: z.coerce.number().min(30).max(250).optional(),
  timezone: z.string().min(1).max(80).default("Australia/Brisbane"),
  lifeExpectancy: z.coerce.number().int().min(40).max(120).default(85),
  trainingPersona: z.string().min(1).max(80).default("disciplined"),
  currentTraining: z.string().max(2000).optional(),
  trainingExperience: z.string().max(2000).optional(),
  weeklyAvailability: z.string().max(500).optional(),
  injuries: z.string().max(500).optional(),
  sleepContext: z.string().max(1000).optional(),
  nutritionContext: z.string().max(1000).optional(),
  workLifeContext: z.string().max(2000).optional(),
  values: z.string().max(2000).optional(),
  structuredContext: z.string().max(20000).optional(),
  zone2CeilingBpm: z.coerce.number().int().min(80).max(220).optional(),
  thresholdHrBpm: z.coerce.number().int().min(100).max(230).optional(),
  maxHrBpm: z.coerce.number().int().min(120).max(240).optional(),
  thresholdPaceSecPerKm: z.coerce.number().int().min(180).max(900).optional(),
  misogiTitle: z.string().max(160).optional(),
  misogiWhy: z.string().max(1000).optional(),
  misogiDate: z.string().optional(),
  openAiKey: z.string().optional(),
});

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in before editing your foundation." }, { status: 401 });
  }

  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in before editing your foundation." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Check the foundation fields and try again." }, { status: 400 });
  }

  const data = parsed.data;
  const dateOfBirth = parseDateOnly(data.dateOfBirth);
  const misogiDate = parseDateOnly(data.misogiDate);

  await prisma.user.update({
    where: { id: user.id },
    data: { name: data.name },
  });

  const openAiKey = data.openAiKey?.trim();
  const structured = data.structuredContext ? parseTrainingContext(data.structuredContext) : null;
  const legacyFromStructured = structured ? trainingContextToLegacyFields(structured) : null;

  const profileData = {
    dateOfBirth,
    heightCm: data.heightCm,
    weightKg: data.weightKg,
    timezone: data.timezone,
    lifeExpectancy: data.lifeExpectancy,
    trainingPersona: data.trainingPersona,
    currentTraining: legacyFromStructured?.currentTraining ?? data.currentTraining,
    trainingExperience: legacyFromStructured?.trainingExperience ?? data.trainingExperience,
    weeklyAvailability: legacyFromStructured?.weeklyAvailability ?? data.weeklyAvailability,
    injuries: legacyFromStructured?.injuries ?? data.injuries,
    sleepContext: legacyFromStructured?.sleepContext ?? data.sleepContext,
    nutritionContext: legacyFromStructured?.nutritionContext ?? data.nutritionContext,
    workLifeContext: legacyFromStructured?.workLifeContext ?? data.workLifeContext,
    values: legacyFromStructured?.values ?? data.values,
    structuredContext: data.structuredContext ?? undefined,
    zone2CeilingBpm: data.zone2CeilingBpm,
    thresholdHrBpm: data.thresholdHrBpm,
    maxHrBpm: data.maxHrBpm,
    thresholdPaceSecPerKm: data.thresholdPaceSecPerKm,
    ...(openAiKey ? { encryptedOpenAiKey: encryptOpenAiKey(openAiKey) } : {}),
  };

  await prisma.profile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      ...profileData,
    },
    update: profileData,
  });

  if (data.misogiTitle && misogiDate) {
    await prisma.misogiChallenge.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        year: misogiDate.getUTCFullYear(),
        title: data.misogiTitle,
        why: data.misogiWhy ?? "",
        deadline: misogiDate,
      },
      update: {
        year: misogiDate.getUTCFullYear(),
        title: data.misogiTitle,
        why: data.misogiWhy ?? "",
        deadline: misogiDate,
      },
    });
  }

  const updated = await prisma.user.findUnique({
    where: { id: user.id },
    include: { profile: true, misogi: true },
  });

  return NextResponse.json({ user: updated });
}
