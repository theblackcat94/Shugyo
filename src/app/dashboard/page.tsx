import Link from "next/link";
import {
  Activity,
  Bike,
  Dumbbell,
  Moon,
  Mountain,
  Utensils,
  Waves,
} from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { KaizenWorkshop, MisogiHorizon, ShugyoPath } from "@/components/journey-visuals";
import {
  activities,
  demoUser,
  friends,
  lifeStats,
  meals,
  routines,
  sleepTrend,
  weeklyPlan,
} from "@/lib/mock-data";
import { adaptiveQuote, quoteForTerrain } from "@/lib/ai";
import { getCurrentUser } from "@/lib/current-user";
import { formatDateDMY } from "@/lib/dates";
import { assessRecovery, computeJourneyState, practiceCountInDays } from "@/lib/metrics";

const quote = adaptiveQuote("doing-well");

const navItems = [
  ["Path", "/dashboard"],
  ["Practice", "/command"],
  ["Refinement", "/plan"],
  ["Sleep", "/sleep"],
  ["Food", "/food"],
  ["Friends", "/friends"],
  ["Misogi", "/misogi"],
] as const;

function daysUntil(date?: Date | null) {
  if (!date) {
    return "Not set";
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.ceil((date.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  return diff > 0 ? `${diff}d` : "horizon reached";
}

function PathNav() {
  return (
    <nav className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
      <Link className="flex items-center gap-3" href="/">
        <div className="flex size-10 items-center justify-center rounded-md border border-stone-500 bg-stone-950 text-stone-100">
          <Mountain size={19} />
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em]">Shugyo</p>
          <p className="text-xs text-stone-400">The daily practice of becoming.</p>
        </div>
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {navItems.map(([label, href]) => (
            <Link
              className="rounded-md border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-stone-300 transition hover:bg-stone-900 hover:text-white"
              href={href}
              key={href}
            >
              {label}
            </Link>
          ))}
        </div>
        <AccountMenu />
      </div>
    </nav>
  );
}

function SignalCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
}) {
  return (
    <section className="ink-panel min-w-0 rounded-lg p-5">
      <div className="mb-6 flex items-center justify-between text-stone-400">
        <span className="min-w-0 text-xs uppercase tracking-[0.18em] sm:tracking-[0.24em]">{label}</span>
        {icon}
      </div>
      <div className="text-3xl font-semibold tracking-tight text-stone-50">{value}</div>
      <p className="mt-2 text-sm leading-6 text-stone-400">{detail}</p>
    </section>
  );
}

function SectionHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-5">
      <p className="text-xs uppercase tracking-[0.18em] text-stone-500 sm:tracking-[0.28em]">{eyebrow}</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight text-stone-50">{title}</h2>
    </div>
  );
}

export default async function PathPage() {
  const user = await getCurrentUser();
  const profile = user?.profile;
  const dob = profile?.dateOfBirth ? formatDateDMY(profile.dateOfBirth) : demoUser.dob;
  const lifeExpectancy = profile?.lifeExpectancy ?? demoUser.lifeExpectancy;
  const life = lifeStats(dob, lifeExpectancy);
  const misogiTitle = user
    ? user.misogi?.title ?? "No annual horizon set yet."
    : "Ride 240km before sunrise-to-sunset cutoff.";
  const misogiHorizon = user ? daysUntil(user.misogi?.deadline) : "142d";
  const userName = user?.name ?? "Zach";
  const latestPlan = user?.plans?.[0];
  const userSleep = user?.sleepRecords ?? [];
  const userActivities = user?.activities ?? [];
  const userMeals = user?.meals ?? [];
  const userRoutines = user?.routines ?? [];
  const averageSleep = user
    ? userSleep.length
      ? userSleep.reduce((total, item) => total + item.durationHours, 0) / userSleep.length
      : null
    : sleepTrend.reduce((total, item) => total + item.hours, 0) / sleepTrend.length;
  const latestSleepHours = user ? userSleep[0]?.durationHours : sleepTrend[sleepTrend.length - 1]?.hours;
  const totalProtein = user
    ? userMeals.length
      ? userMeals.reduce((total, meal) => total + meal.proteinG, 0)
      : null
    : meals.reduce((total, meal) => total + meal.protein, 0);
  const trainingLoad = user
    ? userActivities.length
      ? userActivities.reduce((total, item) => total + item.loadScore, 0)
      : null
    : activities.reduce((total, item) => total + item.load, 0);
  const displayMeals = user
    ? userMeals.map((meal) => ({
        name: meal.name,
        protein: meal.proteinG,
        carbs: meal.carbsG,
        fat: meal.fatG,
      }))
    : meals;
  const displaySleepTrend = user
    ? userSleep.slice().reverse().map((item) => ({
        day: item.date.toLocaleDateString("en-AU", { weekday: "short" }),
        hours: item.durationHours,
        recovery: item.bodyBattery ?? 50,
      }))
    : sleepTrend;
  const weekday = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const displayRoutines = user
    ? userRoutines.map((routine) => ({
        day: weekday[routine.dayOfWeek] ?? "Practice day",
        label: routine.label,
        rule: routine.notes ?? `${routine.sport} practice held at ${routine.intensity.toLowerCase()} intensity.`,
      }))
    : routines;

  const recovery = user
    ? assessRecovery({
        sleepRecords: userSleep,
        practiceCount7d: practiceCountInDays(userActivities),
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

  const heroQuote = recovery ? quoteForTerrain(recovery.terrain) : quote;
  const recoveryDetail = recovery?.narrative ?? "Recovery shapes the next practice.";

  return (
    <main className="grain min-h-screen w-full overflow-x-hidden bg-[#080808] px-5 py-5 text-stone-100 sm:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-7xl">
        <PathNav />

        <section className="grid min-h-[78vh] items-center gap-8 py-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div>
            <p className="mb-5 inline-flex max-w-full flex-wrap items-center gap-2 rounded-md border border-stone-600 bg-stone-950 px-3 py-2 text-xs uppercase tracking-[0.14em] text-stone-300 sm:tracking-[0.24em]">
              <Waves size={15} />
              Return to the practice.
            </p>
            <h1 className="max-w-4xl text-balance text-4xl font-semibold leading-[1.02] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {user ? `${userName}'s path across practice, refinement, and transformation.` : "One path across daily practice, refinement, and transformation."}
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-8 text-stone-300 sm:text-lg">
              Sleep, food, training, recovery, and time are signals. The point is not to fill
              a board; it is to keep becoming the person the practice is shaping.
            </p>
          </div>
          <ShugyoPath state={journeyState?.shugyo}>
            <blockquote className="border-l border-stone-600 pl-5 text-xl font-medium leading-8 text-stone-100">
              {heroQuote}
            </blockquote>
          </ShugyoPath>
        </section>

        <section className="grid gap-4 py-6 lg:grid-cols-4">
          <SignalCard
            label="Recovery"
            value={averageSleep === null ? "Not synced" : `${averageSleep.toFixed(1)}h`}
            detail={
              user && recovery
                ? recoveryDetail
                : user
                  ? latestSleepHours
                    ? `Last record brought ${latestSleepHours.toFixed(1)}h of sleep.`
                    : "Sync Garmin or add sleep records to let recovery shape the next practice."
                  : `Last night brought ${latestSleepHours?.toFixed(1)}h of sleep. Let recovery shape the next practice.`
            }
            icon={<Moon size={20} />}
          />
          <SignalCard
            label="Training"
            value={trainingLoad === null ? "No records" : `${trainingLoad}`}
            detail={
              user
                ? userActivities.length
                  ? "Recent training is being held as context for the next practice."
                  : "Sync Garmin during onboarding or from Settings to bring training into the path."
                : "Load is held as context so the path stays disciplined and sustainable."
            }
            icon={<Activity size={20} />}
          />
          <SignalCard
            label="Nourishment"
            value={totalProtein === null ? "No meals" : `${totalProtein}g`}
            detail={user ? "Logged meals will shape nourishment and recovery guidance." : "Protein logged today supports recovery, not a number to chase."}
            icon={<Utensils size={20} />}
          />
          <SignalCard
            label="Misogi"
            value={misogiHorizon}
            detail={
              user?.misogi
                ? `${misogiTitle} The annual horizon remains visible while today's practice stays simple.`
                : "Set an annual challenge during onboarding or in Settings when the horizon is ready."
            }
            icon={<Mountain size={20} />}
          />
        </section>

        {latestPlan ? (
          <section className="py-6">
            <div className="ink-panel rounded-lg p-5">
              <SectionHeader eyebrow="Adaptive guide" title={latestPlan.title} />
              <pre className="whitespace-pre-wrap rounded-md bg-stone-950 p-4 text-sm leading-7 text-stone-300">
                {latestPlan.content}
              </pre>
            </div>
          </section>
        ) : null}

        <section className="grid gap-6 py-6 lg:grid-cols-3">
          <ShugyoPath state={journeyState?.shugyo} />
          <KaizenWorkshop state={journeyState?.kaizen} />
          <MisogiHorizon state={journeyState?.misogi} />
        </section>

        <section className="grid gap-6 py-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="ink-panel min-w-0 rounded-lg p-5">
            <SectionHeader eyebrow="Weekly refinement" title="Refine what matters" />
            <div className="grid gap-3">
              {user ? latestPlan ? (
                <pre className="whitespace-pre-wrap rounded-md bg-stone-950 p-4 text-sm leading-7 text-stone-300">
                  {latestPlan.content}
                </pre>
              ) : (
                <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-500">
                  Generate your first adaptive guide in onboarding so weekly refinement starts from your real context.
                </div>
              ) : weeklyPlan.map((item) => (
                <div
                  className="grid gap-4 rounded-md border border-stone-800 bg-stone-950 p-4 sm:grid-cols-[72px_1fr]"
                  key={item.day}
                >
                  <div className="flex h-12 items-center justify-center rounded-md bg-stone-100 text-sm font-bold text-stone-950">
                    {item.day}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-100">{item.focus}</p>
                    <p className="mt-1 text-sm leading-6 text-stone-400">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="paper-panel min-w-0 rounded-lg p-5">
            <p className="text-xs uppercase tracking-[0.18em] text-stone-600 sm:tracking-[0.28em]">Life horizon</p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-stone-950">
              A reflective horizon, not a finish line
            </h2>
            <p className="mt-5 text-5xl font-semibold tracking-tight">{life.remaining.toLocaleString()}</p>
            <p className="mt-2 text-sm text-stone-700">estimated days remaining</p>
            <p className="mt-5 text-sm leading-7 text-stone-700">
              Based on DOB {dob} and a configurable {lifeExpectancy} year horizon.
              This is contemplative context only; a new horizon always appears.
            </p>
          </div>
        </section>

        <section className="grid gap-6 py-6 lg:grid-cols-3">
          <div className="ink-panel min-w-0 rounded-lg p-5">
            <SectionHeader eyebrow="Recovery" title="Sleep as terrain" />
            <div className="signal-bars">
              {displaySleepTrend.length ? displaySleepTrend.map((item) => (
                <div className="flex flex-1 flex-col items-center gap-2" key={item.day}>
                  <div className="signal-bar" style={{ height: `${Math.max(28, item.recovery)}%` }} title={`${item.hours}h sleep`} />
                  <span className="text-xs text-stone-500">{item.day}</span>
                </div>
              )) : (
                <div className="flex h-full w-full items-center justify-center rounded-md border border-stone-800 bg-stone-950 p-4 text-center text-sm leading-6 text-stone-500">
                  No recovery records yet. Sync Garmin during onboarding or from Settings.
                </div>
              )}
            </div>
          </div>

          <div className="ink-panel min-w-0 rounded-lg p-5">
            <SectionHeader eyebrow="Nourishment" title="Meals that support the path" />
            <div className="space-y-3">
              {displayMeals.length ? displayMeals.map((meal) => (
                <div className="rounded-md bg-stone-950 p-4" key={meal.name}>
                  <p className="min-w-0 break-words font-medium text-stone-100">{meal.name}</p>
                  <p className="mt-2 text-sm text-stone-500">
                    Protein {meal.protein}g / Carbs {meal.carbs}g / Fat {meal.fat}g
                  </p>
                </div>
              )) : (
                <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-500">
                  No meals logged yet.
                </div>
              )}
            </div>
          </div>

          <div className="ink-panel min-w-0 rounded-lg p-5">
            <SectionHeader eyebrow="Companions" title="Shared witness" />
            <div className="space-y-3">
              {user ? (
                <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-500">
                  Companions will appear here after you choose what to share. No sample relationships are shown on signed-in accounts.
                </div>
              ) : friends.map((friend) => (
                <div className="rounded-md border border-stone-800 bg-stone-950 p-4" key={friend.name}>
                  <p className="font-semibold">{friend.name}</p>
                  <p className="mt-2 text-sm text-stone-400">{friend.status}</p>
                  <p className="mt-1 text-sm text-stone-500">{friend.signal}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid gap-6 py-6 pb-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="ink-panel min-w-0 rounded-lg p-5">
            <SectionHeader eyebrow="Signals" title="Garmin as quiet context" />
            <p className="text-sm leading-7 text-stone-400">
              Official Garmin access remains a server-side boundary. Signals inform the practice
              without becoming the point of the practice.
            </p>
          </div>

          <div className="ink-panel min-w-0 rounded-lg p-5">
            <SectionHeader eyebrow="Commitments" title="The practice works around real life" />
            <div className="grid gap-3 sm:grid-cols-2">
              {displayRoutines.length ? displayRoutines.map((routine) => (
                <div className="rounded-md border border-stone-800 bg-stone-950 p-4" key={routine.label}>
                  <div className="mb-3 flex items-center gap-2 text-stone-300">
                    {routine.label.toLowerCase().includes("cycling") ? <Bike size={18} /> : <Dumbbell size={18} />}
                    <p className="font-semibold text-stone-100">{routine.day}</p>
                  </div>
                  <p className="text-sm text-stone-300">{routine.label}</p>
                  <p className="mt-2 text-sm leading-6 text-stone-500">{routine.rule}</p>
                </div>
              )) : (
                <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-500 sm:col-span-2">
                  Add training context in onboarding so the app can protect the commitments that matter.
                </div>
              )}
            </div>
          </div>
        </section>

        <footer className="border-t border-stone-900 px-5 py-6 text-center text-xs uppercase tracking-[0.24em] text-stone-600">
          Return to the practice. The work continues.
        </footer>
      </div>
    </main>
  );
}
