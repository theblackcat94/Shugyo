import { Brain } from "lucide-react";
import { PlanDiff } from "@/components/plan-diff";
import { RecoveryTerrainPanel } from "@/components/recovery-terrain";
import { ShugyoPath } from "@/components/journey-visuals";
import { PageFrame, Panel } from "@/components/page-frame";
import { quoteForTerrain } from "@/lib/ai";
import { getCurrentUser } from "@/lib/current-user";
import { extractTodayPractice } from "@/lib/plan-content";
import { assessRecovery, computeJourneyState, practiceCountInDays, sleepAverageHours } from "@/lib/metrics";
import { practicesDueToday } from "@/lib/practices-due";
import { lifestyleSignals } from "@/lib/mock-data";
import { prisma } from "@/lib/prisma";

function startOfDay(date = new Date()) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

export default async function CommandPage() {
  const user = await getCurrentUser();
  const latestPlan = user?.plans?.[0];
  const pathNote = user
    ? await prisma.dailyPathNote.findUnique({
        where: {
          userId_date: {
            userId: user.id,
            date: startOfDay(),
          },
        },
      })
    : null;

  const todayPractice =
    pathNote?.todayPractice ?? (latestPlan ? extractTodayPractice(latestPlan.content) : null);

  const recovery = user
    ? assessRecovery({
        sleepRecords: user.sleepRecords,
        practiceCount7d: practiceCountInDays(user.activities),
      })
    : null;

  const dueToday = user?.dailyPractices?.length ? practicesDueToday(user.dailyPractices) : [];
  const sleepAvg = user ? sleepAverageHours(user.sleepRecords) : null;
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
        sleepAvg != null ? { label: "Sleep", value: `${sleepAvg.toFixed(1)}h avg` } : null,
        recovery ? { label: "Practices", value: `${recovery.practiceCount7d} this week` } : null,
        user.meals.length ? { label: "Nourishment", value: `${user.meals.length} logged` } : null,
      ].filter(Boolean) as { label: string; value: string }[]
    : lifestyleSignals.map((signal) => ({ label: signal.label, value: signal.value }));

  return (
    <PageFrame
      eyebrow="Shugyo"
      title="What practice is shaping me today?"
      description="Return to the practice. One honest session, recovery in view, refinements when they are due."
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <ShugyoPath state={journeyState?.shugyo}>
          {todayPractice ? (
            <div className="rounded-md border border-stone-800 bg-stone-950 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Today&apos;s practice</p>
              <p className="mt-2 text-lg font-semibold leading-7 text-stone-100">{todayPractice}</p>
              {pathNote?.why ? <p className="mt-3 text-sm leading-6 text-stone-400">{pathNote.why}</p> : null}
            </div>
          ) : (
            <p className="text-sm text-stone-500">Generate your guide in Settings to shape today&apos;s path.</p>
          )}
        </ShugyoPath>

        <Panel title="Discipline" eyebrow="Now">
          <Brain className="mb-4 text-stone-300" size={20} />
          <blockquote className="border-l border-stone-600 pl-4 text-xl font-semibold leading-8 text-stone-100">
            {quoteForTerrain(recovery?.terrain ?? "steady")}
          </blockquote>
        </Panel>
      </div>

      {user && recovery ? (
        <div className="mt-6">
          <RecoveryTerrainPanel
            hrvTrend={recovery.hrvTrend}
            practiceCount7d={recovery.practiceCount7d}
            sleepAvg={recovery.sleepAvgHours}
            terrain={recovery.terrain}
          />
        </div>
      ) : null}

      {pathNote ? (
        <div className="mt-6">
          <PlanDiff
            originalPractice={pathNote.originalPractice}
            shifted={pathNote.shifted}
            todayPractice={pathNote.todayPractice}
          />
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Panel title="Signals" eyebrow="Recovery context">
          <div className="grid gap-3 sm:grid-cols-2">
            {displaySignals.length ? (
              displaySignals.map((signal) => (
                <div className="rounded-md bg-stone-950 p-4" key={signal.label}>
                  <p className="text-xs uppercase tracking-[0.18em] text-stone-500">{signal.label}</p>
                  <p className="mt-2 text-lg font-semibold text-stone-100">{signal.value}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-stone-500 sm:col-span-2">Connect Garmin or add records.</p>
            )}
          </div>
        </Panel>

        <Panel title="Refinements due today" eyebrow="Kaizen">
          {dueToday.length ? (
            <div className="space-y-2">
              {dueToday.map((practice) => (
                <div className="rounded-md border border-stone-800 bg-stone-950 p-3" key={practice.id}>
                  <p className="font-semibold text-stone-100">{practice.title}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.14em] text-stone-500">Due today</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-stone-500">
              {user?.dailyPractices?.length
                ? "No refinements scheduled for today. Return to the practice."
                : "Add daily refinements in Settings."}
            </p>
          )}
        </Panel>
      </div>
    </PageFrame>
  );
}
