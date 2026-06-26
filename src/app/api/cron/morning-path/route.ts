import { NextResponse } from "next/server";
import { generateMorningPathNote } from "@/lib/coaching/morning-path";
import { prisma } from "@/lib/prisma";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }

  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const users = await prisma.user.findMany({ select: { id: true } });
  const results = [];

  for (const user of users) {
    try {
      const note = await generateMorningPathNote(user.id);
      results.push({ userId: user.id, terrain: note.terrain, ok: true });
    } catch (error) {
      results.push({
        userId: user.id,
        ok: false,
        error: error instanceof Error ? error.message : "Failed.",
      });
    }
  }

  return NextResponse.json({ processed: results.length, results });
}
