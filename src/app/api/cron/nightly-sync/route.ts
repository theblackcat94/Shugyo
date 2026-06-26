import { NextResponse } from "next/server";
import { runNightlySyncForAllUsers } from "@/lib/coaching/morning-path";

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

  const results = await runNightlySyncForAllUsers();
  return NextResponse.json({ synced: results.length, results });
}
