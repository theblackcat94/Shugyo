"use client";

import { ArrowLeft, ArrowRight, Check, KeyRound, Save, Sparkles, Watch } from "lucide-react";
import { useState } from "react";
import { LockedTimeBlocksEditor } from "@/components/locked-time-blocks-editor";
import { TrainingContextForm } from "@/components/training-context-form";
import { PracticesEditor } from "@/components/practices-editor";
import { PathGenerationScene } from "@/components/path-generation-scene";
import { createPracticeDraft, type PracticeDraft } from "@/lib/practice-draft";
import { createLockedTimeBlockDraft, type LockedTimeBlockDraft } from "@/lib/locked-time-blocks";
import {
  serializeTrainingContext,
  validateTrainingContext,
  validateLockedTimeBlock,
  type TrainingContextStructured,
} from "@/lib/training-context";
import { trainingPersonas } from "@/lib/training-personas";

type OnboardingInitial = {
  signedIn: boolean;
  name: string;
  dateOfBirth: string;
  heightCm: string;
  weightKg: string;
  timezone: string;
  lifeExpectancy: string;
  trainingPersona: string;
  trainingContext: TrainingContextStructured;
  lockedBlocks: LockedTimeBlockDraft[];
  misogiTitle: string;
  misogiWhy: string;
  misogiDate: string;
  hasGarmin: boolean;
  openAiKey: string;
  openAiConfigured: boolean;
  practices: PracticeDraft[];
};

const steps = [
  "Character creation",
  "Life and training context",
  "Daily refinements",
  "Annual Misogi",
  "Integrations",
  "Adaptive setup",
  "After onboarding",
] as const;

export function OnboardingForm({ initial }: { initial: OnboardingInitial }) {
  const [form, setForm] = useState(initial);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [garminSyncing, setGarminSyncing] = useState(false);
  const [garminSynced, setGarminSynced] = useState(false);
  const [stravaSyncing, setStravaSyncing] = useState(false);
  const [stravaSynced, setStravaSynced] = useState(false);
  const [practices, setPractices] = useState<PracticeDraft[]>(
    initial.practices.length ? initial.practices : [createPracticeDraft()],
  );
  const [trainingContext, setTrainingContext] = useState<TrainingContextStructured>(initial.trainingContext);
  const [lockedBlocks, setLockedBlocks] = useState<LockedTimeBlockDraft[]>(
    initial.lockedBlocks.length ? initial.lockedBlocks : [],
  );
  const [openAiConfigured, setOpenAiConfigured] = useState(initial.openAiConfigured);
  const [savingKey, setSavingKey] = useState(false);

  function update(field: keyof OnboardingInitial, value: string | boolean) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function profilePayload(hasGarmin = form.hasGarmin) {
    return {
      name: form.name,
      dateOfBirth: form.dateOfBirth || undefined,
      heightCm: form.heightCm || undefined,
      weightKg: form.weightKg || undefined,
      timezone: form.timezone,
      lifeExpectancy: form.lifeExpectancy,
      trainingPersona: form.trainingPersona,
      structuredContext: serializeTrainingContext(trainingContext),
      misogiTitle: form.misogiTitle || undefined,
      misogiWhy: form.misogiWhy || undefined,
      misogiDate: form.misogiDate || undefined,
      hasGarmin,
    };
  }

  async function savePractices() {
    const response = await fetch("/api/practices", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        practices: practices.map((practice) => ({
          title: practice.title.trim(),
          scheduleType: practice.scheduleType,
          scheduleDays: practice.scheduleType === "weekdays" ? practice.scheduleDays : undefined,
          timesPerWeek: practice.scheduleType === "times_per_week" ? practice.timesPerWeek : undefined,
        })),
      }),
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      setStatus(payload.error ?? "Unable to save daily refinements.");
      return false;
    }

    return true;
  }

  async function saveTimeBlocks() {
    const filledBlocks = lockedBlocks.filter((block) => block.label.trim());

    for (const block of filledBlocks) {
      const error = validateLockedTimeBlock(block);
      if (error) {
        setStatus(error);
        return false;
      }
    }

    if (!initial.signedIn) {
      return true;
    }

    const response = await fetch("/api/time-blocks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        blocks: filledBlocks.map((block) => ({
          label: block.label.trim(),
          sport: block.sport,
          dayOfWeek: block.dayOfWeek,
          startTime: block.startTime,
          endTime: block.endTime,
          notes: block.notes || undefined,
        })),
      }),
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      setStatus(payload.error ?? "Unable to save locked time blocks.");
      return false;
    }

    return true;
  }

  async function saveOpenAiKey() {
    if (!form.openAiKey.trim()) {
      setStatus("Paste an API key before saving.");
      return;
    }

    setSavingKey(true);
    setStatus(null);

    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name || "Practitioner",
        timezone: form.timezone,
        trainingPersona: form.trainingPersona,
        openAiKey: form.openAiKey.trim(),
      }),
    });

    const payload = await response.json().catch(() => ({}));
    setSavingKey(false);

    if (!response.ok) {
      setStatus(payload.error ?? "Unable to save API key.");
      return;
    }

    setOpenAiConfigured(true);
    setForm((current) => ({ ...current, openAiKey: "" }));
    setStatus("API key saved.");
  }

  function validateStep(currentStep: number) {
    if (currentStep === 0) {
      if (!form.name.trim()) return "Name is required.";
      if (!form.dateOfBirth.trim()) return "Date of birth is required.";
      if (!form.timezone.trim()) return "Timezone is required.";
    }

    if (currentStep === 1) {
      const contextError = validateTrainingContext(trainingContext);
      if (contextError) return contextError;

      const filledBlocks = lockedBlocks.filter((block) => block.label.trim());
      for (const block of filledBlocks) {
        const blockError = validateLockedTimeBlock(block);
        if (blockError) return blockError;
      }
    }

    if (currentStep === 2) {
      if (!practices.length || practices.some((practice) => !practice.title.trim())) {
        return "Add at least one daily refinement with a name.";
      }

      if (practices.some((practice) => practice.scheduleType === "weekdays" && practice.scheduleDays.length === 0)) {
        return "Pick at least one day for each scheduled refinement.";
      }
    }

    if (currentStep === 3) {
      if (!form.misogiTitle.trim()) return "Name your Misogi.";
      if (!form.misogiWhy.trim()) return "Say why it matters.";
      if (!form.misogiDate.trim()) return "Set a horizon date.";
    }

    return null;
  }

  async function save() {
    if (!initial.signedIn) {
      window.location.href = "/";
      return false;
    }

    setSaving(true);
    setStatus(null);

    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profilePayload()),
    });

    const payload = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok) {
      setStatus(payload.error ?? "Unable to save character.");
      return false;
    }

    const blocksSaved = await saveTimeBlocks();
    if (!blocksSaved) {
      return false;
    }

    setStatus("Character saved. Settings and the path now reflect your profile.");
    return true;
  }

  async function syncGarmin() {
    if (!initial.signedIn) {
      window.location.href = "/";
      return;
    }

    setGarminSyncing(true);
    setStatus(null);
    update("hasGarmin", true);

    const profileResponse = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profilePayload(true)),
    });

    if (!profileResponse.ok) {
      const payload = await profileResponse.json().catch(() => ({}));
      setGarminSyncing(false);
      setStatus(payload.error ?? "Save the character fields before syncing Garmin.");
      return;
    }

    const response = await fetch("/api/garmin/mock-sync", { method: "POST" });
    const payload = await response.json().catch(() => ({}));
    setGarminSyncing(false);

    if (!response.ok) {
      setStatus(payload.error ?? "Unable to sync Garmin.");
      return;
    }

    setGarminSynced(true);
    setStatus(`Garmin demo sync complete: ${payload.sleepRecords} recovery records and ${payload.activities} activities added.`);
  }

  async function syncStrava() {
    if (!initial.signedIn) {
      window.location.href = "/";
      return;
    }

    setStravaSyncing(true);
    setStatus(null);

    const response = await fetch("/api/integrations/strava/mock-connect", { method: "POST" });
    const payload = await response.json().catch(() => ({}));
    setStravaSyncing(false);

    if (!response.ok) {
      setStatus(payload.error ?? "Unable to connect Strava.");
      return;
    }

    setStravaSynced(true);
    setStatus(`Strava demo sync complete: ${payload.activities} activities added.`);
  }

  async function generateGuide() {
    const saved = await save();

    if (!saved) {
      return;
    }

    setGenerating(true);
    setStatus(null);

    const response = await fetch("/api/ai/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const payload = await response.json().catch(() => ({}));
    setGenerating(false);

    if (!response.ok) {
      setStatus(payload.error ?? "Unable to generate the adaptive guide.");
      return;
    }

    setStatus(
      payload.warning
        ? `Starter guide saved. ${payload.warning}`
        : "Adaptive guide saved. The Path page now has your first plan.",
    );
  }

  const inputClass =
    "rounded-md border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-stone-400";
  const labelClass = "grid gap-2 text-sm text-stone-300";

  async function next() {
    setStatus(null);
    const error = validateStep(step);

    if (error) {
      setStatus(error);
      return;
    }

    if (step === 2 && initial.signedIn) {
      const saved = await savePractices();
      if (!saved) {
        return;
      }
    }

    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  function back() {
    setStatus(null);
    setStep((current) => Math.max(current - 1, 0));
  }

  return (
    <>
      <PathGenerationScene active={generating} message="Walking the path..." />
      <div className="grid gap-5">
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-2">
          {steps.map((label, index) => (
            <button
              className={
                index === step
                  ? "rounded-md bg-stone-100 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-stone-950"
                  : index < step
                    ? "rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-xs uppercase tracking-[0.14em] text-stone-300"
                    : "rounded-md border border-stone-900 bg-[#0c0c0b] px-3 py-2 text-xs uppercase tracking-[0.14em] text-stone-600"
              }
              key={label}
              onClick={() => setStep(index)}
              type="button"
            >
              {index < step ? <Check className="mr-1 inline" size={12} /> : null}
              {label}
            </button>
          ))}
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-stone-900">
          <div className="h-full bg-stone-100 transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
        </div>
      </div>

      <section className="ink-panel rounded-lg p-5">
        {step === 0 ? (
          <div className="grid gap-5">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Character creation</p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-50">Build your starting practitioner.</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                Name <span className="text-stone-500">*</span>
                <input className={inputClass} onChange={(event) => update("name", event.target.value)} required value={form.name} />
              </label>
              <label className={labelClass}>
                Date of birth <span className="text-stone-500">*</span>
                <input
                  className={inputClass}
                  inputMode="numeric"
                  onChange={(event) => update("dateOfBirth", event.target.value)}
                  placeholder="DD/MM/YYYY"
                  value={form.dateOfBirth}
                />
              </label>
              <label className={labelClass}>
                Height (cm)
                <input className={inputClass} onChange={(event) => update("heightCm", event.target.value)} placeholder="184" type="number" value={form.heightCm} />
              </label>
              <label className={labelClass}>
                Weight (kg)
                <input className={inputClass} onChange={(event) => update("weightKg", event.target.value)} placeholder="86.4" step="0.1" type="number" value={form.weightKg} />
              </label>
              <label className={labelClass}>
                Timezone
                <input className={inputClass} onChange={(event) => update("timezone", event.target.value)} value={form.timezone} />
              </label>
              <label className={labelClass}>
                Reflective life horizon
                <input className={inputClass} onChange={(event) => update("lifeExpectancy", event.target.value)} type="number" value={form.lifeExpectancy} />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {trainingPersonas.map((persona) => {
                const selected = form.trainingPersona === persona.value;

                return (
                  <button
                    className={
                      selected
                        ? "rounded-md border border-stone-200 bg-stone-100 p-4 text-left text-stone-950"
                        : "rounded-md border border-stone-800 bg-stone-950 p-4 text-left text-stone-300 transition hover:border-stone-500 hover:bg-stone-900"
                    }
                    key={persona.value}
                    onClick={() => update("trainingPersona", persona.value)}
                    type="button"
                  >
                    <p className="text-sm font-semibold">{persona.title}</p>
                    <p className={selected ? "mt-2 text-sm leading-6 text-stone-700" : "mt-2 text-sm leading-6 text-stone-500"}>
                      {persona.description}
                    </p>
                    <p className="mt-3 text-xs uppercase tracking-[0.16em] text-stone-600">
                      Trait: {persona.perk}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-5">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Life and training context</p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-50">Give the guide enough truth to be useful.</h2>
              <p className="mt-2 text-sm leading-6 text-stone-500">Structured where it helps. The guide uses this to shape your week without fighting your real life.</p>
            </div>

            <TrainingContextForm context={trainingContext} onChange={setTrainingContext} />

            <div className="rounded-md border border-stone-800 bg-stone-950 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Hard-locked time blocks</p>
              <h3 className="mt-2 text-lg font-semibold text-stone-100">Commitments the plan must never overlap</h3>
              <div className="mt-4">
                <LockedTimeBlocksEditor blocks={lockedBlocks} onChange={setLockedBlocks} />
              </div>
              {!lockedBlocks.length ? (
                <button
                  className="mt-3 text-sm text-stone-400 underline underline-offset-4"
                  onClick={() => setLockedBlocks([createLockedTimeBlockDraft()])}
                  type="button"
                >
                  Add your first locked block
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Daily refinements</p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-50">What will you refine steadily?</h2>
              <p className="mt-2 text-sm leading-6 text-stone-500">Kaizen items — small practices you want to nail. Set the rhythm.</p>
            </div>
            <PracticesEditor onChange={setPractices} practices={practices} />
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Annual Misogi</p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-50">Name the horizon.</h2>
            </div>
            <label className={labelClass}>
              Challenge <span className="text-stone-500">*</span>
              <input className={inputClass} onChange={(event) => update("misogiTitle", event.target.value)} placeholder="Ride 240km before sunset" required value={form.misogiTitle} />
            </label>
            <label className={labelClass}>
              Why this could change you <span className="text-stone-500">*</span>
              <textarea className={`${inputClass} min-h-32 resize-y`} onChange={(event) => update("misogiWhy", event.target.value)} placeholder="What transformation are you preparing for?" required value={form.misogiWhy} />
            </label>
            <label className={labelClass}>
              Horizon date <span className="text-stone-500">*</span>
              <input className={inputClass} inputMode="numeric" onChange={(event) => update("misogiDate", event.target.value)} placeholder="DD/MM/YYYY" required value={form.misogiDate} />
            </label>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="grid gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Integrations</p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-50">Connect useful signals.</h2>
              <p className="mt-2 text-sm leading-6 text-stone-500">
                Each user connects their own Garmin or Strava account. Your tokens stay encrypted per account. Demo mode is only used when the server has no OAuth credentials yet.
              </p>
            </div>
            <label className="flex items-start gap-3 text-sm leading-6 text-stone-300">
              <input checked={form.hasGarmin} className="mt-1 size-4 accent-stone-200" onChange={(event) => update("hasGarmin", event.target.checked)} type="checkbox" />
              I use Garmin and want recovery/training signals to shape the practice.
            </label>
            {form.hasGarmin ? (
              <div className="grid gap-3 rounded-md border border-stone-800 bg-stone-950 p-4">
                <p className="text-sm leading-6 text-stone-400">
                  Official Garmin credentials are not configured yet, so onboarding can sync a demo Garmin dataset into your account now.
                </p>
                <button
                  className="inline-flex w-fit items-center justify-center gap-2 rounded-md bg-stone-100 px-4 py-3 text-sm font-semibold text-stone-950 transition hover:bg-white disabled:opacity-60"
                  disabled={garminSyncing}
                  onClick={syncGarmin}
                  type="button"
                >
                  <Watch size={17} />
                  {garminSyncing ? "Syncing Garmin..." : garminSynced ? "Garmin synced" : "Connect Garmin (demo)"}
                </button>
              </div>
            ) : null}
            <div className="grid gap-3 rounded-md border border-stone-800 bg-stone-950 p-4">
              <p className="text-sm leading-6 text-stone-400">
                Strava can import run and ride history the same way while OAuth credentials are not configured.
              </p>
              <button
                className="inline-flex w-fit items-center justify-center gap-2 rounded-md border border-stone-700 bg-stone-950 px-4 py-3 text-sm font-semibold text-stone-100 transition hover:bg-stone-900 disabled:opacity-60"
                disabled={stravaSyncing}
                onClick={syncStrava}
                type="button"
              >
                {stravaSyncing ? "Syncing Strava..." : stravaSynced ? "Strava synced" : "Connect Strava (demo)"}
              </button>
            </div>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="grid gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Adaptive setup</p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-50">Generate the first path.</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <label className={labelClass}>
                OpenAI API key
                <input
                  className={inputClass}
                  onChange={(event) => update("openAiKey", event.target.value)}
                  placeholder={openAiConfigured ? "Saved — paste to replace" : "sk-..."}
                  type="password"
                  value={form.openAiKey}
                />
              </label>
              <button
                className="inline-flex h-[50px] items-center justify-center gap-2 rounded-md border border-stone-700 px-4 text-sm font-semibold text-stone-100 transition hover:bg-stone-900 disabled:opacity-60"
                disabled={savingKey || !form.openAiKey.trim()}
                onClick={saveOpenAiKey}
                type="button"
              >
                <KeyRound size={16} />
                {savingKey ? "Saving..." : "Save key"}
              </button>
            </div>
            <p className="text-sm leading-6 text-stone-500">
              {openAiConfigured ? "Key saved. " : ""}Optional — server key is used if configured. Otherwise a starter guide is saved.
            </p>
            <button
              className="inline-flex w-fit items-center justify-center gap-2 rounded-md bg-stone-100 px-5 py-3 text-sm font-semibold text-stone-950 transition hover:bg-white disabled:opacity-60"
              disabled={generating || saving}
              onClick={generateGuide}
              type="button"
            >
              <Sparkles size={17} />
              {generating ? "Generating guide..." : "Generate starting path"}
            </button>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="grid gap-5">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-stone-500">After onboarding</p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-50">Where this goes</h2>
            </div>
            <div className="grid gap-3 text-sm leading-6 text-stone-300">
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4">Profile details move into Settings.</div>
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4">Misogi and improvement targets become Goals.</div>
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4">Garmin and OpenAI live under Integrations.</div>
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4">The generated guide appears on the Path page as your first adaptive setup.</div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                className="inline-flex items-center justify-center gap-2 rounded-md bg-stone-100 px-5 py-3 text-sm font-semibold text-stone-950 transition hover:bg-white disabled:opacity-60"
                disabled={saving}
                onClick={save}
                type="button"
              >
                <Save size={17} />
                {saving ? "Saving character..." : "Save character"}
              </button>
              <a className="inline-flex items-center justify-center gap-2 rounded-md border border-stone-700 bg-stone-950 px-5 py-3 text-sm font-semibold text-stone-100 transition hover:bg-stone-900" href="/dashboard">
                Enter the practice
                <ArrowRight size={17} />
              </a>
            </div>
          </div>
        ) : null}
      </section>

      {status ? <p className="text-sm leading-6 text-stone-400">{status}</p> : null}

      <div className="flex flex-wrap justify-between gap-3">
        <button
          className="inline-flex items-center justify-center gap-2 rounded-md border border-stone-700 bg-stone-950 px-4 py-3 text-sm font-semibold text-stone-100 transition hover:bg-stone-900 disabled:opacity-40"
          disabled={step === 0}
          onClick={back}
          type="button"
        >
          <ArrowLeft size={17} />
          Back
        </button>
        {step < steps.length - 1 ? (
          <button
            className="inline-flex items-center justify-center gap-2 rounded-md bg-stone-100 px-5 py-3 text-sm font-semibold text-stone-950 transition hover:bg-white"
            onClick={next}
            type="button"
          >
            Continue
            <ArrowRight size={17} />
          </button>
        ) : null}
      </div>
      </div>
    </>
  );
}
