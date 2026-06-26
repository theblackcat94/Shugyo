"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";

export function MondayReviewButton() {
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function beginWeek() {
    setLoading(true);
    setStatus(null);

    const response = await fetch("/api/ai/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "monday_review", persist: true }),
    });

    setLoading(false);

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setStatus(payload.error ?? "Unable to begin the week.");
      return;
    }

    setStatus("Week reflection saved. Refresh to read it.");
  }

  return (
    <div className="rounded-md border border-stone-800 bg-stone-950 p-4">
      <button
        className="inline-flex items-center gap-2 rounded-md bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-950 disabled:opacity-60"
        disabled={loading}
        onClick={beginWeek}
        type="button"
      >
        <Sparkles size={16} />
        {loading ? "Reflecting..." : "Begin the week"}
      </button>
      {status ? <p className="mt-3 text-sm text-stone-400">{status}</p> : null}
    </div>
  );
}
