"use client";

import {
  INJURY_AREA_OPTIONS,
  PRIMARY_SPORT_OPTIONS,
  type TrainingContextStructured,
} from "@/lib/training-context";

const inputClass =
  "rounded-md border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-stone-400";
const labelClass = "grid gap-2 text-sm text-stone-300";
const sectionClass = "grid gap-4 rounded-md border border-stone-800 bg-stone-950 p-4";

function NumberField({
  label,
  value,
  onChange,
  max = 7,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  max?: number;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input
        className={inputClass}
        max={max}
        min={0}
        onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))}
        type="number"
        value={value ?? ""}
      />
    </label>
  );
}

export function TrainingContextForm({
  context,
  onChange,
}: {
  context: TrainingContextStructured;
  onChange: (context: TrainingContextStructured) => void;
}) {
  function patch<K extends keyof TrainingContextStructured>(
    section: K,
    value: Partial<TrainingContextStructured[K]>,
  ) {
    onChange({
      ...context,
      [section]: { ...(context[section] as object), ...value },
    });
  }

  function toggleSport(list: string[], sport: string) {
    return list.includes(sport) ? list.filter((item) => item !== sport) : [...list, sport];
  }

  return (
    <div className="grid gap-5">
      <div className={sectionClass}>
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Current training</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <NumberField
            label="Run (days/week)"
            onChange={(value) => patch("currentTraining", { runDaysPerWeek: value })}
            value={context.currentTraining.runDaysPerWeek}
          />
          <NumberField
            label="Gym (days/week)"
            onChange={(value) => patch("currentTraining", { gymDaysPerWeek: value })}
            value={context.currentTraining.gymDaysPerWeek}
          />
          <NumberField
            label="Cycle (days/week)"
            onChange={(value) => patch("currentTraining", { cycleDaysPerWeek: value })}
            value={context.currentTraining.cycleDaysPerWeek}
          />
          <NumberField
            label="Swim (days/week)"
            onChange={(value) => patch("currentTraining", { swimDaysPerWeek: value })}
            value={context.currentTraining.swimDaysPerWeek}
          />
        </div>
        <label className={labelClass}>
          Training focus
          <select
            className={inputClass}
            onChange={(event) =>
              patch("currentTraining", { focus: event.target.value as TrainingContextStructured["currentTraining"]["focus"] })
            }
            value={context.currentTraining.focus}
          >
            <option value="">Select focus</option>
            <option value="performance">Performance</option>
            <option value="health">Health and longevity</option>
            <option value="aesthetic">Aesthetic / physique</option>
            <option value="mixed">Mixed</option>
          </select>
        </label>
        <label className={labelClass}>
          Anything else about current training
          <textarea
            className={`${inputClass} min-h-20 resize-y`}
            onChange={(event) => patch("currentTraining", { notes: event.target.value })}
            placeholder="Long runs, recent blocks, what performance means to you..."
            value={context.currentTraining.notes}
          />
        </label>
      </div>

      <div className={sectionClass}>
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Experience</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Years training"
            max={60}
            onChange={(value) => patch("experience", { years: value })}
            value={context.experience.years}
          />
          <label className={labelClass}>
            Coaching history
            <input
              className={inputClass}
              onChange={(event) => patch("experience", { coachingHistory: event.target.value })}
              placeholder="Self-coached, past coach, none"
              value={context.experience.coachingHistory}
            />
          </label>
        </div>
        <div>
          <p className="mb-2 text-xs text-stone-500">Primary sports</p>
          <div className="flex flex-wrap gap-2">
            {PRIMARY_SPORT_OPTIONS.map((sport) => {
              const selected = context.experience.primarySports.includes(sport);

              return (
                <button
                  className={
                    selected
                      ? "rounded-md bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-950"
                      : "rounded-md border border-stone-700 px-3 py-1.5 text-xs text-stone-400"
                  }
                  key={sport}
                  onClick={() => patch("experience", { primarySports: toggleSport(context.experience.primarySports, sport) })}
                  type="button"
                >
                  {sport}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Strengths
            <input className={inputClass} onChange={(event) => patch("experience", { strengths: event.target.value })} value={context.experience.strengths} />
          </label>
          <label className={labelClass}>
            Weaknesses
            <input className={inputClass} onChange={(event) => patch("experience", { weaknesses: event.target.value })} value={context.experience.weaknesses} />
          </label>
        </div>
        <label className={labelClass}>
          Equipment access
          <input
            className={inputClass}
            onChange={(event) => patch("experience", { equipment: event.target.value })}
            placeholder="Gym, home setup, pool, bike, watch..."
            value={context.experience.equipment}
          />
        </label>
      </div>

      <div className={sectionClass}>
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Weekly availability</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Days available per week"
            onChange={(value) => patch("availability", { daysPerWeek: value })}
            value={context.availability.daysPerWeek}
          />
          <label className={labelClass}>
            Preferred time of day
            <select
              className={inputClass}
              onChange={(event) =>
                patch("availability", { preferredTime: event.target.value as TrainingContextStructured["availability"]["preferredTime"] })
              }
              value={context.availability.preferredTime}
            >
              <option value="">Select</option>
              <option value="morning">Morning</option>
              <option value="midday">Midday</option>
              <option value="evening">Evening</option>
              <option value="mixed">Mixed</option>
            </select>
          </label>
        </div>
        <label className={labelClass}>
          Availability notes
          <input
            className={inputClass}
            onChange={(event) => patch("availability", { notes: event.target.value })}
            placeholder="Travel weeks, early meetings, weekend family time..."
            value={context.availability.notes}
          />
        </label>
      </div>

      <div className={sectionClass}>
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Injuries and cautions</p>
        <label className={labelClass}>
          Status
          <select
            className={inputClass}
            onChange={(event) => patch("injuries", { status: event.target.value as TrainingContextStructured["injuries"]["status"] })}
            value={context.injuries.status}
          >
            <option value="none">None</option>
            <option value="history">History only</option>
            <option value="active">Active caution</option>
          </select>
        </label>
        <div>
          <p className="mb-2 text-xs text-stone-500">Areas</p>
          <div className="flex flex-wrap gap-2">
            {INJURY_AREA_OPTIONS.map((area) => {
              const selected = context.injuries.areas.includes(area);

              return (
                <button
                  className={
                    selected
                      ? "rounded-md bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-950"
                      : "rounded-md border border-stone-700 px-3 py-1.5 text-xs text-stone-400"
                  }
                  key={area}
                  onClick={() => patch("injuries", { areas: toggleSport(context.injuries.areas, area) })}
                  type="button"
                >
                  {area}
                </button>
              );
            })}
          </div>
        </div>
        <label className={labelClass}>
          Injury notes
          <input className={inputClass} onChange={(event) => patch("injuries", { notes: event.target.value })} value={context.injuries.notes} />
        </label>
      </div>

      <div className={sectionClass}>
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Sleep and recovery</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField
            label="Typical sleep (hours)"
            max={12}
            onChange={(value) => patch("sleep", { typicalHours: value })}
            value={context.sleep.typicalHours}
          />
          <label className={labelClass}>
            Sleep quality
            <select
              className={inputClass}
              onChange={(event) => patch("sleep", { quality: event.target.value as TrainingContextStructured["sleep"]["quality"] })}
              value={context.sleep.quality}
            >
              <option value="">Select</option>
              <option value="good">Good</option>
              <option value="variable">Variable</option>
              <option value="poor">Often poor</option>
            </select>
          </label>
          <label className={labelClass}>
            Stress level
            <select
              className={inputClass}
              onChange={(event) => patch("sleep", { stressLevel: event.target.value as TrainingContextStructured["sleep"]["stressLevel"] })}
              value={context.sleep.stressLevel}
            >
              <option value="">Select</option>
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>
        <label className={labelClass}>
          Recovery notes
          <textarea className={`${inputClass} min-h-16 resize-y`} onChange={(event) => patch("sleep", { notes: event.target.value })} value={context.sleep.notes} />
        </label>
      </div>

      <div className={sectionClass}>
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Nutrition</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Diet style
            <input
              className={inputClass}
              onChange={(event) => patch("nutrition", { style: event.target.value })}
              placeholder="High protein, flexible, vegetarian..."
              value={context.nutrition.style}
            />
          </label>
          <label className={labelClass}>
            Nutrition goal
            <input
              className={inputClass}
              onChange={(event) => patch("nutrition", { goal: event.target.value })}
              placeholder="Recovery, steady energy, body comp..."
              value={context.nutrition.goal}
            />
          </label>
        </div>
        <label className="flex items-center gap-3 text-sm text-stone-300">
          <input
            checked={context.nutrition.tracksFood}
            className="size-4 accent-stone-200"
            onChange={(event) => patch("nutrition", { tracksFood: event.target.checked })}
            type="checkbox"
          />
          I track food with some regularity
        </label>
        <label className={labelClass}>
          Nutrition notes
          <textarea className={`${inputClass} min-h-16 resize-y`} onChange={(event) => patch("nutrition", { notes: event.target.value })} value={context.nutrition.notes} />
        </label>
      </div>

      <div className={sectionClass}>
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Work and life</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Work schedule
            <input
              className={inputClass}
              onChange={(event) => patch("workLife", { workSchedule: event.target.value })}
              placeholder="9-5, shift work, remote..."
              value={context.workLife.workSchedule}
            />
          </label>
          <label className={labelClass}>
            Family commitments
            <input
              className={inputClass}
              onChange={(event) => patch("workLife", { familyCommitments: event.target.value })}
              placeholder="School drop-off, weekends with kids..."
              value={context.workLife.familyCommitments}
            />
          </label>
        </div>
        <label className={labelClass}>
          Life shape notes
          <textarea className={`${inputClass} min-h-16 resize-y`} onChange={(event) => patch("workLife", { notes: event.target.value })} value={context.workLife.notes} />
        </label>
      </div>

      <label className={labelClass}>
        What kind of person are you trying to become?
        <textarea
          className={`${inputClass} min-h-24 resize-y`}
          onChange={(event) => onChange({ ...context, values: event.target.value })}
          placeholder="Character, craft, purpose, relationships, discipline."
          value={context.values}
        />
      </label>
    </div>
  );
}
