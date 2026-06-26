"use client";

import { Plus, Trash2 } from "lucide-react";
import { createPracticeDraft, type PracticeDraft } from "@/lib/practice-draft";

export type { PracticeDraft };
export { createPracticeDraft };

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function PracticesEditor({
  practices,
  onChange,
}: {
  practices: PracticeDraft[];
  onChange: (practices: PracticeDraft[]) => void;
}) {
  function updatePractice(id: string, patch: Partial<PracticeDraft>) {
    onChange(practices.map((practice) => (practice.id === id ? { ...practice, ...patch } : practice)));
  }

  function toggleDay(id: string, day: number) {
    onChange(
      practices.map((practice) => {
        if (practice.id !== id) {
          return practice;
        }

        const days = practice.scheduleDays.includes(day)
          ? practice.scheduleDays.filter((value) => value !== day)
          : [...practice.scheduleDays, day].sort((a, b) => a - b);

        return { ...practice, scheduleDays: days };
      }),
    );
  }

  return (
    <div className="grid gap-4">
      {practices.map((practice) => (
        <div className="grid gap-3 rounded-md border border-stone-800 bg-stone-950 p-4" key={practice.id}>
          <div className="flex items-start gap-3">
            <input
              className="flex-1 rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100 outline-none focus:border-stone-400"
              onChange={(event) => updatePractice(practice.id, { title: event.target.value })}
              placeholder="Mobility, reading, meditation, protein target..."
              value={practice.title}
            />
            {practices.length > 1 ? (
              <button
                className="rounded-md border border-stone-700 p-2 text-stone-400 transition hover:bg-stone-900 hover:text-stone-200"
                onClick={() => onChange(practices.filter((item) => item.id !== practice.id))}
                type="button"
              >
                <Trash2 size={16} />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {(["daily", "weekdays", "times_per_week"] as const).map((type) => (
              <button
                className={
                  practice.scheduleType === type
                    ? "rounded-md bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-950"
                    : "rounded-md border border-stone-700 px-3 py-1.5 text-xs text-stone-400 transition hover:border-stone-500"
                }
                key={type}
                onClick={() => updatePractice(practice.id, { scheduleType: type })}
                type="button"
              >
                {type === "daily" ? "Daily" : type === "weekdays" ? "Specific days" : "X / week"}
              </button>
            ))}
          </div>

          {practice.scheduleType === "weekdays" ? (
            <div className="flex flex-wrap gap-2">
              {weekdayLabels.map((label, index) => {
                const selected = practice.scheduleDays.includes(index);

                return (
                  <button
                    className={
                      selected
                        ? "rounded-md bg-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-950"
                        : "rounded-md border border-stone-700 px-2.5 py-1 text-xs text-stone-500"
                    }
                    key={label}
                    onClick={() => toggleDay(practice.id, index)}
                    type="button"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ) : null}

          {practice.scheduleType === "times_per_week" ? (
            <label className="grid gap-1 text-xs text-stone-400">
              Times per week
              <input
                className="w-24 rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                max={7}
                min={1}
                onChange={(event) => updatePractice(practice.id, { timesPerWeek: Number(event.target.value) || 1 })}
                type="number"
                value={practice.timesPerWeek}
              />
            </label>
          ) : null}
        </div>
      ))}

      {practices.length < 8 ? (
        <button
          className="inline-flex w-fit items-center gap-2 rounded-md border border-stone-700 px-3 py-2 text-sm text-stone-300 transition hover:bg-stone-900"
          onClick={() => onChange([...practices, createPracticeDraft()])}
          type="button"
        >
          <Plus size={16} />
          Add refinement
        </button>
      ) : null}
    </div>
  );
}

export function formatPracticeSchedule(practice: {
  scheduleType: string;
  scheduleDays: string | null;
  timesPerWeek: number | null;
}) {
  if (practice.scheduleType === "daily") {
    return "Daily";
  }

  if (practice.scheduleType === "times_per_week") {
    return `${practice.timesPerWeek ?? 3}x / week`;
  }

  const days = (practice.scheduleDays ?? "")
    .split(",")
    .filter(Boolean)
    .map((value) => weekdayLabels[Number(value)] ?? value);

  return days.length ? days.join(", ") : "Pick days";
}
