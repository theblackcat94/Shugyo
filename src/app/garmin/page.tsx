import { Activity, ShieldCheck } from "lucide-react";
import { ShugyoPath } from "@/components/journey-visuals";
import { PageFrame, Panel } from "@/components/page-frame";

const capabilities = ["Sleep", "Heart rate", "HRV", "Body Battery", "Activities", "Calories", "Stress", "Training"];

export default function GarminPage() {
  return (
    <PageFrame
      eyebrow="Signals"
      title="Garmin informs the path quietly."
      description="The integration provides recovery and training context while the user remains focused on practice, refinement, and preparation."
    >
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Panel title="Connection state" eyebrow="Boundary">
          <Activity className="mb-5 text-stone-300" size={22} />
          <p className="text-4xl font-semibold text-stone-50">Mock mode</p>
          <p className="mt-4 text-sm leading-7 text-stone-400">
            Real Garmin credentials belong in server environment variables. No browser-exposed
            Garmin secrets, and no raw signal should become a public performance board by default.
          </p>
        </Panel>

        <ShugyoPath>
          <p className="text-sm leading-6 text-stone-400">
            Signals are weather on the path. They change how the practice is approached, but they
            do not replace the practice itself.
          </p>
        </ShugyoPath>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel title="Supported signals" eyebrow="Quiet context">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {capabilities.map((item) => (
              <div className="rounded-md bg-stone-950 p-4 text-sm text-stone-200" key={item}>
                {item}
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Use with restraint" eyebrow="Design principle">
          <div className="flex gap-3 rounded-md border border-stone-800 bg-stone-950 p-4">
            <ShieldCheck className="mt-0.5 shrink-0 text-stone-300" size={18} />
            <p className="text-sm leading-6 text-stone-300">
              Translate raw data into humane guidance: protect recovery, adjust load, and return
              attention to the path rather than the device.
            </p>
          </div>
        </Panel>
      </div>
    </PageFrame>
  );
}
