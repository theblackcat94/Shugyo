import { Brain, ShieldCheck } from "lucide-react";
import { KaizenWorkshop } from "@/components/journey-visuals";
import { MondayReviewButton } from "@/components/monday-review-button";
import { PageFrame, Panel } from "@/components/page-frame";
import { formatPracticeSchedule } from "@/components/practices-editor";
import { getCurrentUser } from "@/lib/current-user";
import { assessRecovery, computeJourneyState, practiceCountInDays } from "@/lib/metrics";
import {
  adaptationRules,
  goalStack,
  lifestyleSignals,
  trainingStyles,
  weeklyPlan,
} from "@/lib/mock-data";

export default async function PlanPage() {
  const user = await getCurrentUser();
  const latestPlan = user?.plans?.[0];
  const displayGoals = user
    ? user.misogi
      ? [
          {
            title: "Annual Misogi",
            target: user.misogi.title,
            status: "Preparation horizon",
          },
        ]
      : []
    : goalStack;
  const displayRoutines = user?.dailyPractices?.length
    ? user.dailyPractices.map((practice) => ({
        day: formatPracticeSchedule(practice),
        label: practice.title,
        rule: "Kaizen refinement",
      }))
    : user
      ? user.routines.map((routine) => ({
          day: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][routine.dayOfWeek] ?? "Practice day",
          label: routine.label,
          rule: routine.notes ?? `${routine.sport} practice held at ${routine.intensity.toLowerCase()} intensity.`,
        }))
      : [];
  const recovery = user
    ? assessRecovery({
        sleepRecords: user.sleepRecords,
        practiceCount7d: practiceCountInDays(user.activities),
      })
    : null;
  const journeyState = user && recovery
    ? computeJourneyState({
        practiceCount7d: recovery.practiceCount7d,
        refinementCount: user.dailyPractices?.length ?? 0,
        misogiReadiness: user.misogi?.readiness ?? 30,
        misogiProgress: user.misogi?.progress ?? 10,
        terrain: recovery.terrain,
      })
    : null;
  const displaySignals = user
    ? [
        recovery?.sleepAvgHours != null
          ? { label: "Sleep", value: `${recovery.sleepAvgHours.toFixed(1)}h avg`, impact: recovery.narrative }
          : null,
        user.activities.length ? { label: "Training", value: `${user.activities.length} records`, impact: "Recent load informs the workshop." } : null,
        user.meals.length ? { label: "Nourishment", value: `${user.meals.length} meals`, impact: "Meals support recovery and consistency." } : null,
      ].filter(Boolean) as { label: string; value: string; impact: string }[]
    : lifestyleSignals;
  const displayStyles = user
    ? [
        {
          label: user.profile?.trainingPersona ?? "Practitioner",
          detail: "This persona comes from onboarding and can be refined in Settings.",
        },
      ]
    : trainingStyles;

  return (
    <PageFrame
      eyebrow="Kaizen"
      title="Refine what matters."
      description="Weekly and monthly practice becomes a workshop for small experiments, cleaner systems, and steadier progress."
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <KaizenWorkshop state={journeyState?.kaizen}>
          <div className="grid gap-3 sm:grid-cols-2">
            {displayGoals.length ? displayGoals.map((goal) => (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4" key={goal.title}>
                <p className="text-xs uppercase tracking-[0.18em] text-stone-500">{goal.title}</p>
                <p className="mt-3 font-semibold text-stone-100">{goal.target}</p>
                <p className="mt-2 text-sm text-stone-500">{goal.status}</p>
              </div>
            )) : (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-500 sm:col-span-2">
                Set a Misogi or improvement target during onboarding so this workshop starts from your real horizon.
              </div>
            )}
          </div>
        </KaizenWorkshop>

        <Panel title="Begin the week" eyebrow="Reflection">
          <div className="rounded-md bg-stone-950 p-5">
            <Brain className="mb-5 text-stone-300" />
            <p className="text-2xl font-semibold">Keep the annual horizon connected to today&apos;s craft.</p>
            <p className="mt-4 text-sm leading-7 text-stone-400">
              The Path Guide compares last week to your signals, then shapes the week ahead.
            </p>
          </div>
          {user ? <div className="mt-4"><MondayReviewButton /></div> : null}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Panel title="This week's refinement" eyebrow="Small gains">
          <div className="grid gap-3">
            {user ? latestPlan ? (
              <pre className="whitespace-pre-wrap rounded-md bg-stone-950 p-4 text-sm leading-7 text-stone-300">
                {latestPlan.content}
              </pre>
            ) : (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-500">
                Generate your first adaptive guide in onboarding or Settings.
              </div>
            ) : weeklyPlan.map((item) => (
              <div className="grid gap-4 rounded-md border border-stone-800 bg-stone-950 p-4 sm:grid-cols-[72px_1fr]" key={item.day}>
                <div className="flex h-12 items-center justify-center rounded-md bg-stone-100 text-sm font-bold text-stone-950">
                  {item.day}
                </div>
                <div>
                  <p className="font-semibold text-stone-100">{item.focus}</p>
                  <p className="mt-1 text-sm leading-6 text-stone-400">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Refinement signals" eyebrow="What can improve">
          <div className="grid gap-3">
            {displaySignals.length ? displaySignals.map((signal) => (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4" key={signal.label}>
                <p className="text-xs uppercase tracking-[0.18em] text-stone-500">{signal.label}</p>
                <p className="mt-2 text-xl font-semibold text-stone-100">{signal.value}</p>
                <p className="mt-2 text-sm text-stone-400">{signal.impact}</p>
              </div>
            )) : (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-500">
                Sync Garmin or add records to reveal refinement signals.
              </div>
            )}
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <Panel title="Disciplines in the workshop">
          <div className="grid gap-3 sm:grid-cols-2">
            {displayStyles.map((style) => (
              <div className="rounded-md bg-stone-950 p-4" key={style.label}>
                <p className="font-semibold text-stone-100">{style.label}</p>
                <p className="mt-2 text-sm leading-6 text-stone-500">{style.detail}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Daily refinements" eyebrow="Kaizen">
          <div className="grid gap-3">
            {displayRoutines.length ? displayRoutines.map((routine) => (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-3 text-sm text-stone-300" key={`${routine.day}-${routine.label}`}>
                <span className="text-xs uppercase tracking-[0.14em] text-stone-500">{routine.day}</span>
                <p className="mt-1 font-semibold text-stone-100">{routine.label}</p>
                <p className="mt-1 text-stone-500">{routine.rule}</p>
              </div>
            )) : (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-3 text-sm leading-6 text-stone-500">
                Add daily refinements in Settings.
              </div>
            )}
          </div>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="Rules of refinement">
          <div className="grid gap-3 sm:grid-cols-2">
            {adaptationRules.map((rule) => (
              <div className="flex gap-3 rounded-md border border-stone-800 bg-stone-950 p-4" key={rule}>
                <ShieldCheck className="mt-0.5 shrink-0 text-stone-300" size={18} />
                <p className="text-sm leading-6 text-stone-300">{rule}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </PageFrame>
  );
}
