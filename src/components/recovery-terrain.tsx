"use client";

import { RecoveryTerrain, terrainLabel } from "@/lib/appcontext-gates";
import { terrainHeadline } from "@/lib/ai";

export function RecoveryTerrainPanel({
  terrain,
  sleepAvg,
  hrvTrend,
  practiceCount7d,
}: {
  terrain: RecoveryTerrain;
  sleepAvg: number | null;
  hrvTrend: "rising" | "flat" | "falling" | null;
  practiceCount7d: number;
}) {
  return (
    <div className="rounded-md border border-stone-800 bg-stone-950 p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Recovery terrain</p>
      <p className="mt-2 text-lg font-semibold text-stone-100">{terrainHeadline(terrain)}</p>
      <p className="mt-2 text-sm leading-6 text-stone-400">{terrainLabel(terrain)}</p>
      <div className="mt-4 grid gap-2 text-sm text-stone-500 sm:grid-cols-3">
        <p>{sleepAvg != null ? `${sleepAvg.toFixed(1)}h sleep (7d avg)` : "Sleep data pending"}</p>
        <p>{hrvTrend ? `HRV ${hrvTrend}` : "HRV trend pending"}</p>
        <p>{practiceCount7d} practices (7d)</p>
      </div>
      <div className="recovery-terrain-bar mt-4" data-terrain={terrain}>
        <span />
      </div>
    </div>
  );
}
