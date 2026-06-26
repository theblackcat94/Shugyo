import type { LockedTimeBlockDraft } from "@/lib/locked-time-blocks";

export type TrainingContextStructured = {
  currentTraining: {
    runDaysPerWeek: number | null;
    gymDaysPerWeek: number | null;
    cycleDaysPerWeek: number | null;
    swimDaysPerWeek: number | null;
    focus: "performance" | "aesthetic" | "health" | "mixed" | "";
    notes: string;
  };
  experience: {
    years: number | null;
    primarySports: string[];
    strengths: string;
    weaknesses: string;
    equipment: string;
    coachingHistory: string;
  };
  availability: {
    daysPerWeek: number | null;
    preferredTime: "morning" | "midday" | "evening" | "mixed" | "";
    notes: string;
  };
  injuries: {
    status: "none" | "history" | "active";
    areas: string[];
    notes: string;
  };
  sleep: {
    typicalHours: number | null;
    quality: "good" | "variable" | "poor" | "";
    stressLevel: "low" | "moderate" | "high" | "";
    notes: string;
  };
  nutrition: {
    style: string;
    tracksFood: boolean;
    goal: string;
    notes: string;
  };
  workLife: {
    workSchedule: string;
    familyCommitments: string;
    notes: string;
  };
  values: string;
};

export const INJURY_AREA_OPTIONS = ["Knee", "Lower back", "Shoulder", "Achilles", "Hip", "Other"] as const;

export const PRIMARY_SPORT_OPTIONS = ["Run", "Ride", "Swim", "Gym", "Mobility", "Other"] as const;

export function createDefaultTrainingContext(): TrainingContextStructured {
  return {
    currentTraining: {
      runDaysPerWeek: null,
      gymDaysPerWeek: null,
      cycleDaysPerWeek: null,
      swimDaysPerWeek: null,
      focus: "",
      notes: "",
    },
    experience: {
      years: null,
      primarySports: [],
      strengths: "",
      weaknesses: "",
      equipment: "",
      coachingHistory: "",
    },
    availability: {
      daysPerWeek: null,
      preferredTime: "",
      notes: "",
    },
    injuries: {
      status: "none",
      areas: [],
      notes: "",
    },
    sleep: {
      typicalHours: null,
      quality: "",
      stressLevel: "",
      notes: "",
    },
    nutrition: {
      style: "",
      tracksFood: false,
      goal: "",
      notes: "",
    },
    workLife: {
      workSchedule: "",
      familyCommitments: "",
      notes: "",
    },
    values: "",
  };
}

export function parseTrainingContext(raw: string | null | undefined): TrainingContextStructured {
  if (!raw) {
    return createDefaultTrainingContext();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<TrainingContextStructured>;
    const defaults = createDefaultTrainingContext();

    return {
      currentTraining: { ...defaults.currentTraining, ...parsed.currentTraining },
      experience: { ...defaults.experience, ...parsed.experience },
      availability: { ...defaults.availability, ...parsed.availability },
      injuries: { ...defaults.injuries, ...parsed.injuries },
      sleep: { ...defaults.sleep, ...parsed.sleep },
      nutrition: { ...defaults.nutrition, ...parsed.nutrition },
      workLife: { ...defaults.workLife, ...parsed.workLife },
      values: parsed.values ?? defaults.values,
    };
  } catch {
    return createDefaultTrainingContext();
  }
}

export function serializeTrainingContext(context: TrainingContextStructured) {
  return JSON.stringify(context);
}

function joinParts(parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(". ");
}

export function trainingContextToLegacyFields(context: TrainingContextStructured) {
  const { currentTraining, experience, availability, injuries, sleep, nutrition, workLife } = context;

  const currentTrainingText = joinParts([
    currentTraining.runDaysPerWeek != null ? `Running ${currentTraining.runDaysPerWeek}x/week` : null,
    currentTraining.gymDaysPerWeek != null ? `Gym ${currentTraining.gymDaysPerWeek}x/week` : null,
    currentTraining.cycleDaysPerWeek != null ? `Cycling ${currentTraining.cycleDaysPerWeek}x/week` : null,
    currentTraining.swimDaysPerWeek != null ? `Swimming ${currentTraining.swimDaysPerWeek}x/week` : null,
    currentTraining.focus ? `Focus: ${currentTraining.focus}` : null,
    currentTraining.notes || null,
  ]);

  const experienceText = joinParts([
    experience.years != null ? `${experience.years} years training` : null,
    experience.primarySports.length ? `Primary sports: ${experience.primarySports.join(", ")}` : null,
    experience.strengths ? `Strengths: ${experience.strengths}` : null,
    experience.weaknesses ? `Weaknesses: ${experience.weaknesses}` : null,
    experience.equipment ? `Equipment: ${experience.equipment}` : null,
    experience.coachingHistory ? `Coaching: ${experience.coachingHistory}` : null,
  ]);

  const availabilityText = joinParts([
    availability.daysPerWeek != null ? `${availability.daysPerWeek} days/week available` : null,
    availability.preferredTime ? `Preferred time: ${availability.preferredTime}` : null,
    availability.notes || null,
  ]);

  const injuriesText = joinParts([
    injuries.status === "none" ? "No current injuries" : `Injury status: ${injuries.status}`,
    injuries.areas.length ? `Areas: ${injuries.areas.join(", ")}` : null,
    injuries.notes || null,
  ]);

  const sleepText = joinParts([
    sleep.typicalHours != null ? `Typical sleep ${sleep.typicalHours}h` : null,
    sleep.quality ? `Sleep quality: ${sleep.quality}` : null,
    sleep.stressLevel ? `Stress: ${sleep.stressLevel}` : null,
    sleep.notes || null,
  ]);

  const nutritionText = joinParts([
    nutrition.style ? `Diet: ${nutrition.style}` : null,
    nutrition.tracksFood ? "Tracks food" : "Does not track food closely",
    nutrition.goal ? `Nutrition goal: ${nutrition.goal}` : null,
    nutrition.notes || null,
  ]);

  const workLifeText = joinParts([
    workLife.workSchedule ? `Work: ${workLife.workSchedule}` : null,
    workLife.familyCommitments ? `Family: ${workLife.familyCommitments}` : null,
    workLife.notes || null,
  ]);

  return {
    currentTraining: currentTrainingText,
    trainingExperience: experienceText,
    weeklyAvailability: availabilityText,
    injuries: injuriesText,
    sleepContext: sleepText,
    nutritionContext: nutritionText,
    workLifeContext: workLifeText,
    values: context.values,
  };
}

export function validateTrainingContext(context: TrainingContextStructured) {
  const hasTrainingVolume =
    (context.currentTraining.runDaysPerWeek ?? 0) > 0 ||
    (context.currentTraining.gymDaysPerWeek ?? 0) > 0 ||
    (context.currentTraining.cycleDaysPerWeek ?? 0) > 0 ||
    (context.currentTraining.swimDaysPerWeek ?? 0) > 0 ||
    context.currentTraining.notes.trim().length > 0;

  if (!hasTrainingVolume) {
    return "Add at least one current training frequency or note.";
  }

  if (context.availability.daysPerWeek == null || context.availability.daysPerWeek < 1) {
    return "Weekly availability (days per week) is required.";
  }

  return null;
}

export function validateLockedTimeBlock(block: LockedTimeBlockDraft) {
  if (!block.label.trim()) {
    return "Each locked block needs a label.";
  }

  if (!block.startTime || !block.endTime) {
    return "Start and end times are required.";
  }

  if (block.startTime >= block.endTime) {
    return "End time must be after start time.";
  }

  return null;
}

export function structuredContextSummary(context: TrainingContextStructured) {
  const legacy = trainingContextToLegacyFields(context);

  return {
    currentTraining: legacy.currentTraining,
    experience: legacy.trainingExperience,
    availability: legacy.weeklyAvailability,
    injuries: legacy.injuries,
    sleep: legacy.sleepContext,
    nutrition: legacy.nutritionContext,
    workLife: legacy.workLifeContext,
    values: legacy.values,
  };
}
