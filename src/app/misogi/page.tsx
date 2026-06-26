import { Flame, Mountain, Waves } from "lucide-react";
import { MisogiHorizon } from "@/components/journey-visuals";
import { PageFrame, Panel } from "@/components/page-frame";
import { demoUser, lifeStats } from "@/lib/mock-data";
import { getCurrentUser } from "@/lib/current-user";
import { formatDateDMY } from "@/lib/dates";
import { assessRecovery, computeJourneyState, practiceCountInDays } from "@/lib/metrics";
import { computeMisogiLandscape } from "@/lib/metrics/consistency";

function daysUntil(date?: Date | null) {
  if (!date) {
    return null;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((date.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

export default async function MisogiPage() {
  const user = await getCurrentUser();
  const dob = user?.profile?.dateOfBirth ? formatDateDMY(user.profile.dateOfBirth) : demoUser.dob;
  const lifeExpectancy = user?.profile?.lifeExpectancy ?? demoUser.lifeExpectancy;
  const life = lifeStats(dob, lifeExpectancy);
  const misogiTitle = user?.misogi?.title ?? "Ride 240km before sunrise-to-sunset cutoff.";
  const misogiWhy = user?.misogi?.why;
  const practiceCount = user ? practiceCountInDays(user.activities, 30) : 0;
  const refinementCount = user?.dailyPractices?.length ?? 0;
  const readiness = user?.misogi?.readiness ?? Math.min(85, 25 + practiceCount * 2 + refinementCount * 3);
  const progress = user?.misogi?.progress ?? Math.min(90, practiceCount + refinementCount * 2);
  const daysLeft = daysUntil(user?.misogi?.deadline);
  const landscape = computeMisogiLandscape(readiness, progress, daysLeft);
  const recovery = user
    ? assessRecovery({
        sleepRecords: user.sleepRecords,
        practiceCount7d: practiceCountInDays(user.activities),
      })
    : null;
  const journeyState = user && recovery
    ? computeJourneyState({
        practiceCount7d: recovery.practiceCount7d,
        refinementCount,
        misogiReadiness: readiness,
        misogiProgress: progress,
        terrain: recovery.terrain,
      })
    : null;

  const preparations = landscape.nearHorizon
    ? [
        "Protect recovery as the horizon draws near.",
        "Practice nourishment under fatigue.",
        "Keep preparation disciplined, not urgent.",
        "Let companions witness the journey, not judge the outcome.",
      ]
    : [
        "Protect the weekly long practice.",
        "Practice nourishment under fatigue.",
        "Keep recovery disciplined before intensity.",
        "Let friends witness the preparation, not judge the outcome.",
      ];

  return (
    <PageFrame
      eyebrow="Misogi"
      title="Prepare for the challenge that changes you."
      description="One rare annual undertaking gives deeper meaning to daily practice. Success matters less than who the preparation asks you to become."
    >
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <MisogiHorizon state={journeyState?.misogi}>
          <div className="grid gap-3 sm:grid-cols-2">
            {preparations.map((item) => (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-300" key={item}>
                {item}
              </div>
            ))}
          </div>
        </MisogiHorizon>

        <Panel title="Annual challenge" eyebrow="Current horizon">
          <Flame className="mb-6 text-stone-300" />
          <p className="text-3xl font-semibold text-stone-50">{misogiTitle}</p>
          <p className="mt-5 text-sm leading-7 text-stone-400">
            {misogiWhy
              ? misogiWhy
              : "Weekly practice is judged by one question: does this return you to the path and prepare you to meet the mountain with respect?"}
          </p>
          <p className="mt-4 text-sm text-stone-500">{landscape.preparationLabel}</p>
          {daysLeft != null && daysLeft > 0 ? (
            <p className="mt-2 text-xs uppercase tracking-[0.16em] text-stone-600">{daysLeft} days until the horizon</p>
          ) : null}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Panel title="Life horizon" tone="light" eyebrow="Reflection">
          <p className="text-5xl font-semibold text-stone-950">{life.remaining.toLocaleString()}</p>
          <p className="mt-2 text-sm text-stone-700">estimated days remaining</p>
          <p className="mt-5 text-sm leading-7 text-stone-700">
            Reflective only, configurable, and hideable. It is not a prediction or an end state;
            it is a reminder to choose a worthy path. This is based on DOB {dob} and a {lifeExpectancy}
            year reflective horizon.
          </p>
        </Panel>

        <Panel title="After the summit" eyebrow="Continuous horizons">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-md border border-stone-800 bg-stone-950 p-4">
              <Mountain className="mb-4 text-stone-300" size={22} />
              <p className="font-semibold text-stone-100">A summit changes the landscape.</p>
              <p className="mt-2 text-sm leading-6 text-stone-500">
                Completion is not a permanent end. The next horizon appears when the lesson settles.
              </p>
            </div>
            <div className="rounded-md border border-stone-800 bg-stone-950 p-4">
              <Waves className="mb-4 text-stone-300" size={22} />
              <p className="font-semibold text-stone-100">The preparation remains.</p>
              <p className="mt-2 text-sm leading-6 text-stone-500">
                Daily practice and refinement continue after the challenge has passed.
              </p>
            </div>
          </div>
        </Panel>
      </div>
    </PageFrame>
  );
}
