import {
  createDefaultTrainingContext,
  parseTrainingContext,
  type TrainingContextStructured,
} from "@/lib/training-context";
import { createLockedTimeBlockDraft, type LockedTimeBlockDraft } from "@/lib/locked-time-blocks";

type ProfileLike = {
  structuredContext?: string | null;
  currentTraining?: string | null;
  trainingExperience?: string | null;
  weeklyAvailability?: string | null;
  injuries?: string | null;
  sleepContext?: string | null;
  nutritionContext?: string | null;
  workLifeContext?: string | null;
  values?: string | null;
};

type LockedBlockLike = {
  id: string;
  label: string;
  sport: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  notes: string | null;
};

export function initialTrainingContext(profile?: ProfileLike | null): TrainingContextStructured {
  if (profile?.structuredContext) {
    return parseTrainingContext(profile.structuredContext);
  }

  const defaults = createDefaultTrainingContext();

  return {
    ...defaults,
    currentTraining: { ...defaults.currentTraining, notes: profile?.currentTraining ?? "" },
    experience: { ...defaults.experience, coachingHistory: profile?.trainingExperience ?? "" },
    availability: { ...defaults.availability, notes: profile?.weeklyAvailability ?? "" },
    injuries: { ...defaults.injuries, notes: profile?.injuries ?? "" },
    sleep: { ...defaults.sleep, notes: profile?.sleepContext ?? "" },
    nutrition: { ...defaults.nutrition, notes: profile?.nutritionContext ?? "" },
    workLife: { ...defaults.workLife, notes: profile?.workLifeContext ?? "" },
    values: profile?.values ?? "",
  };
}

export function initialLockedTimeBlocks(blocks?: LockedBlockLike[] | null): LockedTimeBlockDraft[] {
  if (blocks?.length) {
    return blocks.map((block) => ({
      id: block.id,
      label: block.label,
      sport: block.sport,
      dayOfWeek: block.dayOfWeek,
      startTime: block.startTime,
      endTime: block.endTime,
      notes: block.notes ?? "",
    }));
  }

  return [];
}
