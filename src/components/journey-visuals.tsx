import type { JourneyVisualState } from "@/lib/metrics/consistency";

export type JourneyKind = "shugyo" | "kaizen" | "misogi";

export type JourneyVisualProps = {
  kind: JourneyKind;
  title: string;
  question: string;
  stateLabel: string;
  landmarkLabel: string;
  fogLevel?: number;
  pathProgress?: number;
  craftLevel?: number;
  horizonProgress?: number;
  children?: React.ReactNode;
};

const visualClassByKind: Record<JourneyKind, string> = {
  shugyo: "journey-scene journey-shugyo",
  kaizen: "journey-scene journey-kaizen",
  misogi: "journey-scene journey-misogi",
};

export function JourneyVisual({
  kind,
  title,
  question,
  stateLabel,
  landmarkLabel,
  fogLevel = 0.5,
  pathProgress = 0.3,
  craftLevel = 0.3,
  horizonProgress = 0.2,
  children,
}: JourneyVisualProps) {
  const style =
    kind === "shugyo"
      ? ({
          "--journey-fog": fogLevel,
          "--journey-progress": pathProgress,
        } as React.CSSProperties)
      : kind === "kaizen"
        ? ({ "--journey-craft": craftLevel } as React.CSSProperties)
        : ({ "--journey-horizon": horizonProgress } as React.CSSProperties);

  return (
    <section className="ink-panel overflow-hidden rounded-lg">
      <div className={visualClassByKind[kind]} style={style}>
        <div className="journey-art" />
        <div className="journey-sky" />
        <div className="journey-mist" />
        <div className="journey-landmark" />
        <div className="journey-path" />
        <div className="journey-marker journey-marker-one" />
        <div className="journey-marker journey-marker-two" />
        <div className="journey-marker journey-marker-three" />
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-[1fr_0.85fr] sm:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-stone-500">{title}</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-stone-50">{question}</h2>
          <p className="mt-3 text-sm leading-6 text-stone-400">{stateLabel}</p>
        </div>
        <div className="rounded-md border border-stone-800 bg-stone-950 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Next horizon</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-stone-100">{landmarkLabel}</p>
        </div>
      </div>
      {children ? <div className="border-t border-white/10 p-5">{children}</div> : null}
    </section>
  );
}

export function ShugyoPath({
  children,
  state,
}: {
  children?: React.ReactNode;
  state?: JourneyVisualState["shugyo"];
}) {
  return (
    <JourneyVisual
      fogLevel={state?.fogLevel}
      kind="shugyo"
      landmarkLabel={state?.landmarkLabel ?? "A quieter bend in the trail appears after today's practice."}
      pathProgress={state?.pathProgress}
      question="What practice is shaping me today?"
      stateLabel={state?.stateLabel ?? "The path waits without judgement. Each return clears a little more fog."}
      title="Shugyo path"
    >
      {children}
    </JourneyVisual>
  );
}

export function KaizenWorkshop({
  children,
  state,
}: {
  children?: React.ReactNode;
  state?: JourneyVisualState["kaizen"];
}) {
  return (
    <JourneyVisual
      craftLevel={state?.craftLevel}
      kind="kaizen"
      landmarkLabel={state?.landmarkLabel ?? "The craft becomes more balanced, then reveals the next rough edge."}
      question="What am I steadily improving?"
      stateLabel={state?.stateLabel ?? "Refinement happens in small, honest adjustments rather than dramatic reinvention."}
      title="Kaizen workshop"
    >
      {children}
    </JourneyVisual>
  );
}

export function MisogiHorizon({
  children,
  state,
}: {
  children?: React.ReactNode;
  state?: JourneyVisualState["misogi"];
}) {
  return (
    <JourneyVisual
      horizonProgress={state?.horizonProgress}
      kind="misogi"
      landmarkLabel={state?.landmarkLabel ?? "Beyond this summit, another horizon will eventually come into view."}
      question="What challenge am I preparing myself for?"
      stateLabel={state?.stateLabel ?? "The mountain stays visible through the year. Preparation changes the traveller."}
      title="Misogi horizon"
    >
      {children}
    </JourneyVisual>
  );
}
