import { redirect } from "next/navigation";
import { PageFrame } from "@/components/page-frame";
import { createPracticeDraft } from "@/lib/practice-draft";
import { getCurrentUser } from "@/lib/current-user";
import { formatDateDMY } from "@/lib/dates";
import { initialLockedTimeBlocks, initialTrainingContext } from "@/lib/profile-initial";
import { getProvider } from "@/lib/integrations/providers";
import { SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  const initial = {
    name: user.name,
    dateOfBirth: formatDateDMY(user.profile?.dateOfBirth),
    heightCm: user.profile?.heightCm?.toString() ?? "",
    weightKg: user.profile?.weightKg?.toString() ?? "",
    timezone: user.profile?.timezone ?? "Australia/Brisbane",
    lifeExpectancy: user.profile?.lifeExpectancy?.toString() ?? "85",
    trainingPersona: user.profile?.trainingPersona ?? "disciplined",
    trainingContext: initialTrainingContext(user.profile),
    lockedBlocks: initialLockedTimeBlocks(user.lockedTimeBlocks),
    zone2CeilingBpm: user.profile?.zone2CeilingBpm?.toString() ?? "",
    thresholdHrBpm: user.profile?.thresholdHrBpm?.toString() ?? "",
    maxHrBpm: user.profile?.maxHrBpm?.toString() ?? "",
    thresholdPaceSecPerKm: user.profile?.thresholdPaceSecPerKm?.toString() ?? "",
    misogiTitle: user.misogi?.title ?? "",
    misogiWhy: user.misogi?.why ?? "",
    misogiDate: formatDateDMY(user.misogi?.deadline),
    openAiConfigured: Boolean(process.env.OPENAI_API_KEY || user.profile?.encryptedOpenAiKey),
    openAiUserConfigured: Boolean(user.profile?.encryptedOpenAiKey),
    providerConfigured: {
      garmin: getProvider("garmin").configured(),
      strava: getProvider("strava").configured(),
    },
    practices: user.dailyPractices?.length
      ? user.dailyPractices.map((practice) => ({
          id: practice.id,
          title: practice.title,
          scheduleType: practice.scheduleType as "daily" | "weekdays" | "times_per_week",
          scheduleDays: (practice.scheduleDays ?? "")
            .split(",")
            .filter(Boolean)
            .map((value) => Number(value)),
          timesPerWeek: practice.timesPerWeek ?? 3,
        }))
      : [createPracticeDraft()],
    connectedAccounts: ["garmin", "strava"].map((provider) => {
      const account = user.connectedAccounts.find((item) => item.provider === provider);

      return {
        provider,
        status: account?.status ?? "not_connected",
        lastSyncAt: account?.lastSyncAt?.toISOString() ?? null,
        lastImportAt: account?.lastImportAt?.toISOString() ?? null,
        totalActivities: account?._count.activitySources ?? 0,
        syncImported: account?.historicalSyncImported ?? 0,
        syncTotal: account?.historicalSyncTotal ?? null,
        connectionHealth: account?.connectionHealth ?? "not_connected",
        latestJobStatus: account?.syncJobs[0]?.status ?? null,
      };
    }),
  };

  return (
    <PageFrame
      eyebrow="Settings"
      title="Manage the information that shapes the path."
      description="Everything from onboarding lives here — profile, refinements, Misogi, and integrations."
    >
      <SettingsForm initial={initial} />
    </PageFrame>
  );
}
