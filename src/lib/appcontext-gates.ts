export type Horizon = "shugyo" | "kaizen" | "misogi";

export type RecoveryTerrain = "steady" | "thin" | "return";

export type InternalRecoverySignal = "green" | "amber" | "red";

export const APP_CONTEXT_MANTRAS = {
  daily: "Return to the practice.",
  weekly: "Refine what matters.",
  yearly: "Pursue something that changes you.",
} as const;

export const PREFERRED_WORDS = [
  "practice",
  "discipline",
  "reflection",
  "pursuit",
  "journey",
  "training",
  "growth",
  "recovery",
  "refinement",
  "path",
  "character",
  "craft",
  "purpose",
  "mastery",
] as const;

export const FORBIDDEN_UI_PATTERNS = [
  /\bcrush it\b/i,
  /\bwin the day\b/i,
  /\bgrind\b/i,
  /\bdominate\b/i,
  /\bstreak\b/i,
  /\bxp\b/i,
  /\blevel up\b/i,
  /\bNOT EASY\b/,
  /\binjury risk\b/i,
  /\bacute:chronic\b/i,
] as const;

export function terrainFromInternalSignal(signal: InternalRecoverySignal): RecoveryTerrain {
  if (signal === "green") {
    return "steady";
  }

  if (signal === "amber") {
    return "thin";
  }

  return "return";
}

export function terrainLabel(terrain: RecoveryTerrain) {
  const labels: Record<RecoveryTerrain, string> = {
    steady: "Recovery terrain is steady. Continue with intention.",
    thin: "Recovery has been thin. Refine intensity and protect sleep.",
    return: "Time to return gently. Let the path wait without guilt.",
  };

  return labels[terrain];
}

export function terrainGuidance(terrain: RecoveryTerrain) {
  const guidance: Record<RecoveryTerrain, string> = {
    steady: "Hold",
    thin: "Continue with care",
    return: "Return to the practice",
  };

  return guidance[terrain];
}

export function assertAppcontextCopy(text: string) {
  for (const pattern of FORBIDDEN_UI_PATTERNS) {
    if (pattern.test(text)) {
      throw new Error(`Copy violates appcontext language: ${text.slice(0, 80)}`);
    }
  }
}

export function passesDesignGate(input: {
  horizon: Horizon;
  copy: string;
  exposesScore?: boolean;
  punishesMissedDay?: boolean;
}) {
  if (input.punishesMissedDay) {
    return { ok: false, reason: "Missed days must not punish the user." };
  }

  if (input.exposesScore) {
    return { ok: false, reason: "Do not expose numeric scores or streaks." };
  }

  try {
    assertAppcontextCopy(input.copy);
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : "Copy failed appcontext check.",
    };
  }

  return { ok: true, horizon: input.horizon };
}
