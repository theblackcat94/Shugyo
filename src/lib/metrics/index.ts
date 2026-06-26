export { assessRecovery, type RecoveryAssessment, type SleepSample } from "./recovery";
export { computeJourneyState, computeMisogiLandscape, type JourneyVisualState } from "./consistency";

export function practiceCountInDays(
  activities: { startedAt: Date }[],
  days = 7,
  now = new Date(),
) {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - days);

  return activities.filter((activity) => activity.startedAt >= cutoff).length;
}

export function sleepAverageHours(records: { durationHours: number }[], days = 7) {
  const slice = records.slice(0, days);

  if (!slice.length) {
    return null;
  }

  return slice.reduce((total, record) => total + record.durationHours, 0) / slice.length;
}
