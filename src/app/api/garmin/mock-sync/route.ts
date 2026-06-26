import { activities, sleepTrend } from "@/lib/mock-data";
import { getCurrentUser } from "@/lib/current-user";
import { runMockProviderConnect } from "@/lib/integrations/mock-connect";

export async function GET() {
  return Response.json({
    status: "mock",
    connected: false,
    note: "Garmin official API credentials are not configured. This route returns realistic demo sync data.",
    capabilities: ["sleep", "heart-rate", "hrv", "body-battery", "activities", "calories", "stress"],
    sleep: sleepTrend,
    activities,
  });
}

export async function POST() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Sign in before syncing Garmin." }, { status: 401 });
  }

  const result = await runMockProviderConnect(user.id, "garmin");

  return Response.json({
    status: result.status,
    connected: result.connected,
    sleepRecords: result.sleepRecords,
    activities: result.activities,
  });
}
