"use client";

type WarriorState = {
  step: number;
  name: string;
  trainingPersona: string;
  heightCm: string;
  weightKg: string;
  currentTraining: string;
  trainingExperience: string;
  weeklyAvailability: string;
  misogiTitle: string;
  misogiWhy: string;
  hasGarmin: boolean;
  openAiKey: string;
  openAiConfigured?: boolean;
};

const personaAccent: Record<string, string> = {
  disciplined: "#d6d3d1",
  reflective: "#a8a29e",
  endurance: "#78716c",
  hybrid: "#e7e5e4",
};

export function OnboardingWarrior({ state }: { state: WarriorState }) {
  const accent = personaAccent[state.trainingPersona] ?? "#d6d3d1";
  const hasBody = Boolean(state.heightCm || state.weightKg);
  const hasContext = Boolean(state.currentTraining || state.trainingExperience || state.weeklyAvailability);
  const hasMisogi = Boolean(state.misogiTitle || state.misogiWhy);
  const hasGuide = Boolean(state.openAiKey.trim() || state.openAiConfigured);
  const progress = Math.min(100, 18 + state.step * 14 + (state.name ? 6 : 0) + (hasBody ? 4 : 0) + (hasContext ? 6 : 0) + (hasMisogi ? 8 : 0) + (state.hasGarmin ? 5 : 0) + (hasGuide ? 5 : 0));

  return (
    <div className="ink-panel sticky top-6 overflow-hidden rounded-lg p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Your practitioner</p>
      <p className="mt-1 text-sm font-semibold text-stone-100">{state.name.trim() || "Unnamed warrior"}</p>

      <div className="relative mx-auto mt-4 aspect-[3/4] w-full max-w-[220px]">
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_70%,rgba(120,113,108,0.35),transparent_65%)]" />
        <svg aria-hidden className="h-full w-full" viewBox="0 0 200 280">
          <defs>
            <linearGradient id="armor" x1="0%" x2="100%" y1="0%" y2="100%">
              <stop offset="0%" stopColor={accent} />
              <stop offset="100%" stopColor="#44403c" />
            </linearGradient>
          </defs>

          {/* Base silhouette */}
          <ellipse cx="100" cy="250" fill="rgba(0,0,0,0.35)" rx="52" ry="10" />
          <path d="M78 118 Q100 95 122 118 L130 210 Q100 220 70 210 Z" fill="#1c1917" opacity="0.9" />
          <circle cx="100" cy="88" fill="#292524" r="24" />

          {/* Torso armor — appears with body stats */}
          {hasBody ? (
            <path d="M82 122 L118 122 L124 198 Q100 208 76 198 Z" fill="url(#armor)" opacity={state.step >= 0 ? 1 : 0.3} />
          ) : null}

          {/* Shoulder guards — persona selected */}
          {state.trainingPersona ? (
            <>
              <path d="M68 126 L82 118 L86 150 L72 158 Z" fill={accent} opacity="0.85" />
              <path d="M132 126 L118 118 L114 150 L128 158 Z" fill={accent} opacity="0.85" />
            </>
          ) : null}

          {/* Training scroll — context step */}
          {hasContext || state.step >= 1 ? (
            <g opacity={hasContext ? 1 : 0.35}>
              <rect fill="#292524" height="34" rx="2" stroke="#57534e" width="22" x="138" y="150" />
              <line stroke="#a8a29e" x1="142" x2="156" y1="158" y2="158" />
              <line stroke="#78716c" x1="142" x2="156" y1="164" y2="164" />
              <line stroke="#78716c" x1="142" x2="150" y1="170" y2="170" />
            </g>
          ) : null}

          {/* Sword — discipline persona or step 1+ */}
          {(state.trainingPersona === "disciplined" || state.trainingPersona === "hybrid" || state.step >= 1) && (
            <g opacity={state.step >= 1 ? 1 : 0.4}>
              <rect fill="#78716c" height="6" rx="1" width="10" x="42" y="132" />
              <rect fill="#d6d3d1" height="52" rx="1" width="4" x="45" y="80" />
            </g>
          )}

          {/* Bow — endurance */}
          {state.trainingPersona === "endurance" ? (
            <path d="M36 100 Q20 140 36 180" fill="none" opacity="0.9" stroke={accent} strokeWidth="3" />
          ) : null}

          {/* Banner — misogi */}
          {hasMisogi || state.step >= 3 ? (
            <g opacity={hasMisogi ? 1 : 0.35}>
              <line stroke="#57534e" x1="158" x2="158" y1="70" y2="130" />
              <path d="M158 74 L188 82 L158 98 Z" fill={accent} opacity="0.9" />
              {state.misogiTitle ? (
                <text fill="#e7e5e4" fontSize="7" x="160" y="90">
                  {state.misogiTitle.slice(0, 14)}
                  {state.misogiTitle.length > 14 ? "…" : ""}
                </text>
              ) : null}
            </g>
          ) : null}

          {/* Signal ring — integrations */}
          {state.hasGarmin || state.step >= 4 ? (
            <circle
              cx="100"
              cy="88"
              fill="none"
              opacity={state.hasGarmin ? 0.9 : 0.25}
              r="34"
              stroke="#a8a29e"
              strokeDasharray="4 6"
              strokeWidth="1.5"
            />
          ) : null}

          {/* Spirit glow — adaptive guide */}
          {hasGuide || state.step >= 5 ? (
            <circle cx="100" cy="82" fill={accent} opacity={hasGuide ? 0.35 : 0.12} r="12" />
          ) : null}

          {/* Eyes */}
          <circle cx="92" cy="86" fill={state.step >= 5 && hasGuide ? accent : "#78716c"} r="2" />
          <circle cx="108" cy="86" fill={state.step >= 5 && hasGuide ? accent : "#78716c"} r="2" />

          {/* Completion mantle */}
          {state.step >= 6 ? (
            <path d="M70 118 Q100 108 130 118 L126 132 Q100 140 74 132 Z" fill={accent} opacity="0.5" />
          ) : null}
        </svg>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-stone-500">
          <span>Formation</span>
          <span>{progress}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-900">
          <div className="h-full bg-stone-200 transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-stone-500">
        {state.step === 0 && "The silhouette takes shape from who you are."}
        {state.step === 1 && "Training context becomes gear and scroll."}
        {state.step === 2 && "Daily refinements sharpen the craft."}
        {state.step === 3 && "The annual horizon rises as your banner."}
        {state.step === 4 && "Connected signals trace a quiet ring."}
        {state.step === 5 && "The guide awakens — spirit gathers."}
        {state.step === 6 && "Your practitioner is ready to walk the path."}
      </p>
    </div>
  );
}
