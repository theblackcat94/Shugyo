import { Moon } from "lucide-react";
import { ShugyoPath } from "@/components/journey-visuals";
import { PageFrame, Panel } from "@/components/page-frame";
import { getCurrentUser } from "@/lib/current-user";
import { sleepTrend } from "@/lib/mock-data";

export default async function SleepPage() {
  const user = await getCurrentUser();
  const records = user
    ? user.sleepRecords.slice().reverse().map((item) => ({
        day: item.date.toLocaleDateString("en-AU", { weekday: "short" }),
        hours: item.durationHours,
        recovery: item.bodyBattery ?? 50,
        hrv: item.hrvMs,
      }))
    : sleepTrend;
  const latest = user?.sleepRecords?.[0];

  return (
    <PageFrame
      eyebrow="Recovery"
      title="Sleep shapes the next practice."
      description="Duration, HRV, resting heart rate, and body battery are quiet signals. They help the path adapt without turning recovery into a judgement."
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
        <Panel title="Seven nights of terrain" eyebrow="Recovery rhythm">
          <div className="signal-bars">
            {records.length ? records.map((item) => (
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
        </Panel>
        <div className="grid gap-6">
          <ShugyoPath>
            <p className="text-sm leading-6 text-stone-400">
              When recovery is thin, the path narrows. The answer is not more force; it is a wiser return.
            </p>
          </ShugyoPath>
          <Panel title="Guide interpretation" eyebrow="Tonight matters">
            <div className="space-y-4 text-sm leading-7 text-stone-400">
              <p className="flex gap-3">
                <Moon className="mt-0.5 shrink-0 text-stone-300" size={18} />
                {user
                  ? latest
                    ? `Latest sleep: ${latest.durationHours.toFixed(1)}h${latest.hrvMs ? ` with HRV at ${latest.hrvMs}ms` : ""}.`
                    : "Latest sleep will appear after Garmin sync or manual recovery entry."
                  : "Latest sleep: 8.4h with HRV at 69ms."}
              </p>
              <p>{user ? "Let the next practice respond to your actual recovery signal." : "Keep the Saturday ride, but protect Friday night and avoid heavy legs before the ride."}</p>
              <p>Friends can see the practice you choose to share without exposing private raw sleep data.</p>
            </div>
          </Panel>
        </div>
      </div>
    </PageFrame>
  );
}
