import {
  InternalRecoverySignal,
  RecoveryTerrain,
  terrainFromInternalSignal,
  terrainLabel,
} from "@/lib/appcontext-gates";

export type SleepSample = {
  durationHours: number;
  hrvMs?: number | null;
  bodyBattery?: number | null;
  restingHr?: number | null;
};

export type RecoveryAssessment = {
  signal: InternalRecoverySignal;
  terrain: RecoveryTerrain;
  narrative: string;
  quoteState: "doing-well" | "inactive" | "underperforming" | "under-recovered";
  sleepAvgHours: number | null;
  hrvTrend: "rising" | "flat" | "falling" | null;
  practiceCount7d: number;
};

function average(values: number[]) {
  if (!values.length) {
    return null;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

function hrvTrend(samples: SleepSample[]): "rising" | "flat" | "falling" | null {
  const hrvValues = samples.map((sample) => sample.hrvMs).filter((value): value is number => typeof value === "number");

  if (hrvValues.length < 3) {
    return null;
  }

  const recent = average(hrvValues.slice(0, 3));
  const prior = average(hrvValues.slice(3, 6));

  if (recent == null || prior == null) {
    return null;
  }

  if (recent - prior >= 4) {
    return "rising";
  }

  if (prior - recent >= 4) {
    return "falling";
  }

  return "flat";
}

export function assessRecovery(input: {
  sleepRecords: SleepSample[];
  practiceCount7d: number;
}): RecoveryAssessment {
  const recent = input.sleepRecords.slice(0, 7);
  const sleepAvgHours = average(recent.map((record) => record.durationHours));
  const hrvAvg = average(recent.map((record) => record.hrvMs ?? 0).filter(Boolean));
  const bodyBatteryAvg = average(recent.map((record) => record.bodyBattery ?? 0).filter(Boolean));
  const trend = hrvTrend(recent);

  let signal: InternalRecoverySignal = "green";

  if (
    (sleepAvgHours != null && sleepAvgHours < 6.2) ||
    (hrvAvg != null && hrvAvg < 45) ||
    (bodyBatteryAvg != null && bodyBatteryAvg < 45) ||
    trend === "falling"
  ) {
    signal = "amber";
  }

  if (
    (sleepAvgHours != null && sleepAvgHours < 5.5) ||
    (hrvAvg != null && hrvAvg < 38) ||
    (bodyBatteryAvg != null && bodyBatteryAvg < 35)
  ) {
    signal = "red";
  }

  if (input.practiceCount7d === 0 && recent.length === 0) {
    signal = "amber";
  }

  const terrain = terrainFromInternalSignal(signal);

  let narrative = terrainLabel(terrain);

  if (sleepAvgHours != null) {
    narrative += ` Sleep has averaged ${sleepAvgHours.toFixed(1)}h over the last week.`;
  }

  if (trend === "falling") {
    narrative += " HRV has drifted lower recently.";
  } else if (trend === "rising") {
    narrative += " HRV has been gently rising.";
  }

  const quoteState =
    signal === "red"
      ? "under-recovered"
      : signal === "amber"
        ? input.practiceCount7d === 0
          ? "inactive"
          : "underperforming"
        : "doing-well";

  return {
    signal,
    terrain,
    narrative,
    quoteState,
    sleepAvgHours,
    hrvTrend: trend,
    practiceCount7d: input.practiceCount7d,
  };
}
