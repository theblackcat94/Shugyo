"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  createLockedTimeBlockDraft,
  SPORT_OPTIONS,
  WEEKDAY_LABELS,
  type LockedTimeBlockDraft,
} from "@/lib/locked-time-blocks";

export function LockedTimeBlocksEditor({
  blocks,
  onChange,
}: {
  blocks: LockedTimeBlockDraft[];
  onChange: (blocks: LockedTimeBlockDraft[]) => void;
}) {
  function updateBlock(id: string, patch: Partial<LockedTimeBlockDraft>) {
    onChange(blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)));
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm leading-6 text-stone-500">
        Hard-locked commitments the guide must never overlap. These are fixed in your week — the plan works around them.
      </p>

      {blocks.map((block) => (
        <div className="grid gap-3 rounded-md border border-stone-800 bg-stone-950 p-4" key={block.id}>
          <div className="flex items-start gap-3">
            <input
              className="flex-1 rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100 outline-none focus:border-stone-400"
              onChange={(event) => updateBlock(block.id, { label: event.target.value })}
              placeholder="Morning cycle, Masters swim..."
              value={block.label}
            />
            {blocks.length ? (
              <button
                className="rounded-md border border-stone-700 p-2 text-stone-400 transition hover:bg-stone-900 hover:text-stone-200"
                onClick={() => onChange(blocks.filter((item) => item.id !== block.id))}
                type="button"
              >
                <Trash2 size={16} />
              </button>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="grid gap-1 text-xs text-stone-400">
              Sport
              <select
                className="rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                onChange={(event) => updateBlock(block.id, { sport: event.target.value })}
                value={block.sport}
              >
                {SPORT_OPTIONS.map((sport) => (
                  <option key={sport} value={sport}>
                    {sport}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-xs text-stone-400">
              Day
              <select
                className="rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                onChange={(event) => updateBlock(block.id, { dayOfWeek: Number(event.target.value) })}
                value={block.dayOfWeek}
              >
                {WEEKDAY_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-xs text-stone-400">
              Start
              <input
                className="rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                onChange={(event) => updateBlock(block.id, { startTime: event.target.value })}
                type="time"
                value={block.startTime}
              />
            </label>

            <label className="grid gap-1 text-xs text-stone-400">
              End
              <input
                className="rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                onChange={(event) => updateBlock(block.id, { endTime: event.target.value })}
                type="time"
                value={block.endTime}
              />
            </label>
          </div>

          <input
            className="rounded-md border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100 outline-none focus:border-stone-400"
            onChange={(event) => updateBlock(block.id, { notes: event.target.value })}
            placeholder="Optional notes (group ride, squad session...)"
            value={block.notes}
          />
        </div>
      ))}

      {blocks.length < 12 ? (
        <button
          className="inline-flex w-fit items-center gap-2 rounded-md border border-stone-700 px-3 py-2 text-sm text-stone-300 transition hover:bg-stone-900"
          onClick={() => onChange([...blocks, createLockedTimeBlockDraft()])}
          type="button"
        >
          <Plus size={16} />
          Add locked block
        </button>
      ) : null}
    </div>
  );
}
