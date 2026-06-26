import { PageFrame } from "@/components/page-frame";
import { createPracticeDraft } from "@/lib/practice-draft";
import { getCurrentUser } from "@/lib/current-user";
import { formatDateDMY } from "@/lib/dates";
import { initialLockedTimeBlocks, initialTrainingContext } from "@/lib/profile-initial";
import { OnboardingForm } from "./onboarding-form";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  const garminEnabled = Boolean(
    user?.connectedAccounts?.some((connection) => connection.provider === "garmin" && connection.status === "connected") ||
      user?.garminConnections?.some((connection) => connection.status !== "disabled"),
  );
  const initial = {
    signedIn: Boolean(user),
    name: user?.name ?? "",
    dateOfBirth: formatDateDMY(user?.profile?.dateOfBirth),
    heightCm: user?.profile?.heightCm?.toString() ?? "",
    weightKg: user?.profile?.weightKg?.toString() ?? "",
    timezone: user?.profile?.timezone ?? "Australia/Brisbane",
    lifeExpectancy: user?.profile?.lifeExpectancy?.toString() ?? "85",
    trainingPersona: user?.profile?.trainingPersona ?? "disciplined",
    trainingContext: initialTrainingContext(user?.profile),
    lockedBlocks: initialLockedTimeBlocks(user?.lockedTimeBlocks),
    misogiTitle: user?.misogi?.title ?? "",
    misogiWhy: user?.misogi?.why ?? "",
    misogiDate: formatDateDMY(user?.misogi?.deadline),
    hasGarmin: garminEnabled,
    openAiKey: "",
    openAiConfigured: Boolean(user?.profile?.encryptedOpenAiKey || process.env.OPENAI_API_KEY),
    practices: user?.dailyPractices?.length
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
  };

  return (
    <PageFrame
      eyebrow="Onboarding"
      title="Create your starting character."
      description="Who you are, what you refine daily, what you're preparing for."
    >
      <div className="mx-auto max-w-4xl">
        <OnboardingForm initial={initial} />
      </div>
    </PageFrame>
  );
}
