"use client";

import { useState } from "react";

export function MealLogForm() {
  const [form, setForm] = useState({
    name: "",
    proteinG: "",
    carbsG: "",
    fatG: "",
    calories: "",
  });
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setStatus(null);

    const response = await fetch("/api/meals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        proteinG: Number(form.proteinG) || 0,
        carbsG: Number(form.carbsG) || 0,
        fatG: Number(form.fatG) || 0,
        calories: Number(form.calories) || 0,
      }),
    });

    setSaving(false);

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setStatus(payload.error ?? "Unable to log meal.");
      return;
    }

    setForm({ name: "", proteinG: "", carbsG: "", fatG: "", calories: "" });
    setStatus("Logged. Refresh to see it on the path.");
  }

  return (
    <form className="grid gap-3 rounded-md border border-stone-800 bg-stone-950 p-4" onSubmit={submit}>
      <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Log nourishment</p>
      <input
        className="rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
        onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
        placeholder="Meal name"
        required
        value={form.name}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          className="rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
          onChange={(event) => setForm((current) => ({ ...current, proteinG: event.target.value }))}
          placeholder="Protein (g)"
          type="number"
          value={form.proteinG}
        />
        <input
          className="rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
          onChange={(event) => setForm((current) => ({ ...current, calories: event.target.value }))}
          placeholder="Calories (optional)"
          type="number"
          value={form.calories}
        />
      </div>
      <button
        className="inline-flex w-fit rounded-md bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-950 disabled:opacity-60"
        disabled={saving}
        type="submit"
      >
        {saving ? "Logging..." : "Log meal"}
      </button>
      {status ? <p className="text-sm text-stone-400">{status}</p> : null}
    </form>
  );
}
