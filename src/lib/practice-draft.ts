export type PracticeDraft = {
  id: string;
  title: string;
  scheduleType: "daily" | "weekdays" | "times_per_week";
  scheduleDays: number[];
  timesPerWeek: number;
};

export function createPracticeDraft(): PracticeDraft {
  return {
    id: crypto.randomUUID(),
    title: "",
    scheduleType: "daily",
    scheduleDays: [1, 3, 5],
    timesPerWeek: 3,
  };
}
