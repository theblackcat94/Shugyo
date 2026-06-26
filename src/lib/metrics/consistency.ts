export type JourneyVisualState = {
  shugyo: {
    fogLevel: number;
    pathProgress: number;
    stateLabel: string;
    landmarkLabel: string;
  };
  kaizen: {
    craftLevel: number;
    stateLabel: string;
    landmarkLabel: string;
  };
  misogi: {
    horizonProgress: number;
    stateLabel: string;
    landmarkLabel: string;
  };
};

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function computeJourneyState(input: {
  practiceCount7d: number;
  refinementCount: number;
  misogiReadiness: number;
  misogiProgress: number;
  terrain: "steady" | "thin" | "return";
}): JourneyVisualState {
  const consistency = clamp(input.practiceCount7d / 7);
  const fogLevel = input.terrain === "return" ? 0.75 : input.terrain === "thin" ? 0.45 : clamp(0.65 - consistency * 0.4);

  const craftLevel = clamp(input.refinementCount / 6);
  const horizonProgress = clamp((input.misogiReadiness * 0.4 + input.misogiProgress * 0.6) / 100);

  return {
    shugyo: {
      fogLevel,
      pathProgress: consistency,
      stateLabel:
        input.terrain === "return"
          ? "The path waits without judgement. Return when you are ready."
          : consistency >= 0.5
            ? "Repeated practice clears the fog and defines the trail."
            : "Each return clears a little more fog.",
      landmarkLabel:
        consistency >= 0.7
          ? "A bridge appears where consistency has been steady."
          : "A quieter bend in the trail appears after today's practice.",
    },
    kaizen: {
      craftLevel,
      stateLabel:
        craftLevel >= 0.5
          ? "Small refinements are sharpening the craft."
          : "Refinement happens in small, honest adjustments rather than dramatic reinvention.",
      landmarkLabel:
        craftLevel >= 0.6
          ? "The workshop grows more balanced with each honest adjustment."
          : "The craft becomes more balanced, then reveals the next rough edge.",
    },
    misogi: {
      horizonProgress,
      stateLabel:
        horizonProgress >= 0.5
          ? "Preparation is changing the traveller as much as the destination."
          : "The mountain stays visible through the year. Preparation changes the traveller.",
      landmarkLabel:
        horizonProgress >= 0.75
          ? "The summit feels closer, but another horizon will eventually appear."
          : "Beyond this summit, another horizon will eventually come into view.",
    },
  };
}

export function computeMisogiLandscape(readiness: number, progress: number, daysUntilDeadline: number | null) {
  const combined = clamp((readiness * 0.45 + progress * 0.55) / 100);
  const nearHorizon = daysUntilDeadline != null && daysUntilDeadline <= 14;

  return {
    readiness: Math.round(readiness),
    progress: Math.round(progress),
    combined,
    nearHorizon,
    preparationLabel: nearHorizon
      ? "Preparation intensifies as the horizon draws near."
      : "Steady preparation across the year shapes who you become.",
  };
}
