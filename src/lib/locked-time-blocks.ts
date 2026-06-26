export type LockedTimeBlockDraft = {
  id: string;
  label: string;
  sport: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  notes: string;
};

export const WEEKDAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export const SPORT_OPTIONS = ["Run", "Ride", "Swim", "Gym", "Mobility", "Other"] as const;

export function createLockedTimeBlockDraft(): LockedTimeBlockDraft {
  return {
    id: crypto.randomUUID(),
    label: "",
    sport: "Run",
    dayOfWeek: 6,
    startTime: "06:30",
    endTime: "07:30",
    notes: "",
  };
}

export function formatLockedTimeBlock(block: LockedTimeBlockDraft) {
  const day = WEEKDAY_LABELS[block.dayOfWeek] ?? "Day";
  return `${day} ${block.startTime}–${block.endTime}: ${block.label || block.sport} (${block.sport})`;
}

export function formatLockedBlocksForAi(blocks: LockedTimeBlockDraft[]) {
  if (!blocks.length) {
    return [];
  }

  return blocks.map(
    (block) =>
      `HARD LOCK — ${formatLockedTimeBlock(block)}. Never schedule other training during this window.${block.notes ? ` Notes: ${block.notes}` : ""}`,
  );
}
