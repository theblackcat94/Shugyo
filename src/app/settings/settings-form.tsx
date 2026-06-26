"use client";

import { RefreshCcw, Save, Sparkles, Unplug } from "lucide-react";
import { useEffect, useState } from "react";
import { LockedTimeBlocksEditor } from "@/components/locked-time-blocks-editor";
import { TrainingContextForm } from "@/components/training-context-form";
import { PracticesEditor } from "@/components/practices-editor";
import { type PracticeDraft } from "@/lib/practice-draft";
import { createLockedTimeBlockDraft, type LockedTimeBlockDraft } from "@/lib/locked-time-blocks";
import {
  serializeTrainingContext,
  validateLockedTimeBlock,
  validateTrainingContext,
  type TrainingContextStructured,
} from "@/lib/training-context";
import { trainingPersonas } from "@/lib/training-personas";

type SettingsInitial = {
  name: string;
  dateOfBirth: string;
  heightCm: string;
  weightKg: string;
  timezone: string;
  lifeExpectancy: string;
  trainingPersona: string;
  trainingContext: TrainingContextStructured;
  lockedBlocks: LockedTimeBlockDraft[];
  zone2CeilingBpm: string;
  thresholdHrBpm: string;
  maxHrBpm: string;
  thresholdPaceSecPerKm: string;
  misogiTitle: string;
  misogiWhy: string;
  misogiDate: string;
  practices: PracticeDraft[];
  openAiConfigured: boolean;
  openAiUserConfigured: boolean;
  providerConfigured: Record<string, boolean>;
  connectedAccounts: ConnectedAccountInitial[];
};

type ConnectedAccountInitial = {
  provider: string;
  status: string;
  lastSyncAt: string | null;
  lastImportAt: string | null;
  totalActivities: number;
  syncImported: number;
  syncTotal: number | null;
  connectionHealth: string;
  latestJobStatus: string | null;
};

export function SettingsForm({ initial }: { initial: SettingsInitial }) {
  const [form, setForm] = useState({ ...initial, openAiKey: "" });
  const [practices, setPractices] = useState(initial.practices);
  const [trainingContext, setTrainingContext] = useState(initial.trainingContext);
  const [lockedBlocks, setLockedBlocks] = useState(initial.lockedBlocks);
  const [openAiUserConfigured, setOpenAiUserConfigured] = useState(initial.openAiUserConfigured);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const integration = params.get("integration");
    const integrationStatus = params.get("status");

    if (integrationStatus === "connected" && integration) {
      setStatus(`${accountLabels[integration] ?? integration} connected. Run sync to import training signals.`);
    } else if (integrationStatus === "not_configured" && integration) {
      setStatus(`${accountLabels[integration] ?? integration} OAuth is not configured on the server. Use demo connect instead.`);
    } else if (integrationStatus === "oauth_state_failed") {
      setStatus("OAuth handshake failed. Try connecting again.");
    }
  }, []);

  function update(field: keyof typeof form, value: string | boolean) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function savePractices() {
    if (!practices.length || practices.some((practice) => !practice.title.trim())) {
      return true;
    }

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

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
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

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setStatus(payload.error ?? "Unable to save locked time blocks.");
      return false;
    }

    return true;
  }

  async function save() {
    setSaving(true);
    setStatus(null);

    const contextError = validateTrainingContext(trainingContext);
    if (contextError) {
      setSaving(false);
      setStatus(contextError);
      return;
    }

    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        dateOfBirth: form.dateOfBirth || undefined,
        heightCm: form.heightCm || undefined,
        weightKg: form.weightKg || undefined,
        timezone: form.timezone,
        lifeExpectancy: form.lifeExpectancy,
        trainingPersona: form.trainingPersona,
        structuredContext: serializeTrainingContext(trainingContext),
        zone2CeilingBpm: form.zone2CeilingBpm ? Number(form.zone2CeilingBpm) : undefined,
        thresholdHrBpm: form.thresholdHrBpm ? Number(form.thresholdHrBpm) : undefined,
        maxHrBpm: form.maxHrBpm ? Number(form.maxHrBpm) : undefined,
        thresholdPaceSecPerKm: form.thresholdPaceSecPerKm ? Number(form.thresholdPaceSecPerKm) : undefined,
        misogiTitle: form.misogiTitle || undefined,
        misogiWhy: form.misogiWhy || undefined,
        misogiDate: form.misogiDate || undefined,
        openAiKey: form.openAiKey.trim() || undefined,
      }),
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      setSaving(false);
      setStatus(payload.error ?? "Unable to save settings.");
      return;
    }

    const practicesSaved = await savePractices();
    const blocksSaved = await saveTimeBlocks();
    setSaving(false);

    if (!practicesSaved || !blocksSaved) {
      return;
    }

    if (form.openAiKey.trim()) {
      setOpenAiUserConfigured(true);
      setForm((current) => ({ ...current, openAiKey: "" }));
    }

    setStatus("Settings saved.");
  }

  async function generateGuide() {
    setSaving(true);
    setStatus(null);

    if (form.openAiKey.trim()) {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          timezone: form.timezone,
          lifeExpectancy: form.lifeExpectancy,
          trainingPersona: form.trainingPersona,
          openAiKey: form.openAiKey.trim(),
        }),
      });
      setOpenAiUserConfigured(true);
      setForm((current) => ({ ...current, openAiKey: "" }));
    }

    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        dateOfBirth: form.dateOfBirth || undefined,
        timezone: form.timezone,
        lifeExpectancy: form.lifeExpectancy,
        trainingPersona: form.trainingPersona,
        structuredContext: serializeTrainingContext(trainingContext),
        zone2CeilingBpm: form.zone2CeilingBpm ? Number(form.zone2CeilingBpm) : undefined,
        thresholdHrBpm: form.thresholdHrBpm ? Number(form.thresholdHrBpm) : undefined,
        maxHrBpm: form.maxHrBpm ? Number(form.maxHrBpm) : undefined,
        thresholdPaceSecPerKm: form.thresholdPaceSecPerKm ? Number(form.thresholdPaceSecPerKm) : undefined,
        misogiTitle: form.misogiTitle || undefined,
        misogiWhy: form.misogiWhy || undefined,
        misogiDate: form.misogiDate || undefined,
      }),
    });

    await savePractices();
    await saveTimeBlocks();

    const response = await fetch("/api/ai/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, practices: practices.map((p) => p.title) }),
    });

    const payload = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok) {
      setStatus(payload.error ?? "Unable to generate guide.");
      return;
    }

    setStatus(payload.warning ? `Starter guide saved. ${payload.warning}` : "Adaptive guide saved.");
  }

  const inputClass =
    "rounded-md border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-stone-400";
  const labelClass = "grid gap-2 text-sm text-stone-300";
  const accountLabels: Record<string, string> = {
    garmin: "Garmin",
    strava: "Strava",
  };

  function formatDateTime(value: string | null) {
    if (!value) {
      return "Not yet";
    }

    return new Date(value).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  async function connectProvider(provider: string) {
    setSaving(true);
    setStatus(null);

    const oauthConfigured = form.providerConfigured[provider];

    if (oauthConfigured) {
      window.location.href = `/api/integrations/${provider}/connect`;
      return;
    }

    const response = await fetch(`/api/integrations/${provider}/mock-connect`, { method: "POST" });
    const payload = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok) {
      setStatus(payload.error ?? `Unable to connect ${accountLabels[provider] ?? provider}.`);
      return;
    }

    setForm((current) => ({
      ...current,
      connectedAccounts: current.connectedAccounts.map((account) =>
        account.provider === provider
          ? {
              ...account,
              status: "connected",
              connectionHealth: "ready",
              totalActivities: payload.activities ?? account.totalActivities,
              syncImported: payload.imported ?? account.syncImported,
              syncTotal: payload.activities ?? account.syncTotal,
              lastSyncAt: new Date().toISOString(),
              lastImportAt: new Date().toISOString(),
            }
          : account,
      ),
    }));

    const extras =
      provider === "garmin" && payload.sleepRecords
        ? ` ${payload.sleepRecords} recovery records and ${payload.activities} activities imported.`
        : ` ${payload.imported ?? payload.activities ?? 0} activities imported.`;

    setStatus(`${accountLabels[provider] ?? provider} demo connection ready.${extras}`);
  }

  async function syncProvider(provider: string) {
    setSaving(true);
    setStatus(null);

    const response = await fetch(`/api/integrations/${provider}/sync`, { method: "POST" });
    const payload = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok) {
      setStatus(payload.error ?? `Unable to sync ${accountLabels[provider] ?? provider}.`);
      return;
    }

    setStatus(`${accountLabels[provider] ?? provider} brought ${payload.imported ?? 0} training signals into the path.`);
  }

  async function disconnectProvider(provider: string) {
    setSaving(true);
    setStatus(null);

    const response = await fetch(`/api/integrations/${provider}/disconnect`, { method: "POST" });
    const payload = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok) {
      setStatus(payload.error ?? `Unable to disconnect ${accountLabels[provider] ?? provider}.`);
      return;
    }

    setStatus(`${accountLabels[provider] ?? provider} disconnected. Existing imported practice records remain.`);
    setForm((current) => ({
      ...current,
      connectedAccounts: current.connectedAccounts.map((account) =>
        account.provider === provider
          ? {
              ...account,
              status: "not_connected",
              connectionHealth: "not_connected",
              lastSyncAt: null,
              lastImportAt: null,
              syncImported: 0,
              syncTotal: null,
              latestJobStatus: null,
            }
          : account,
      ),
    }));
  }

  return (
    <div className="grid gap-6">
      <section className="ink-panel rounded-lg p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Profile</p>
        <h2 className="mt-2 text-xl font-semibold text-stone-50">Identity and body</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Name
            <input className={inputClass} onChange={(event) => update("name", event.target.value)} value={form.name} />
          </label>
          <label className={labelClass}>
            Date of birth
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
            <input className={inputClass} onChange={(event) => update("heightCm", event.target.value)} type="number" value={form.heightCm} />
          </label>
          <label className={labelClass}>
            Weight (kg)
            <input className={inputClass} onChange={(event) => update("weightKg", event.target.value)} step="0.1" type="number" value={form.weightKg} />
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
      </section>

      <section className="ink-panel rounded-lg p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Character</p>
        <h2 className="mt-2 text-xl font-semibold text-stone-50">Training persona</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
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
              </button>
            );
          })}
        </div>
      </section>

      <section className="ink-panel rounded-lg p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Context</p>
        <h2 className="mt-2 text-xl font-semibold text-stone-50">Life and training</h2>
        <div className="mt-5 grid gap-5">
          <TrainingContextForm context={trainingContext} onChange={setTrainingContext} />
        </div>
      </section>

      <section className="ink-panel rounded-lg p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Schedule</p>
        <h2 className="mt-2 text-xl font-semibold text-stone-50">Hard-locked time blocks</h2>
        <div className="mt-5">
          <LockedTimeBlocksEditor blocks={lockedBlocks} onChange={setLockedBlocks} />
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
      </section>

      <section className="ink-panel rounded-lg p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Optional endurance profile</p>
        <h2 className="mt-2 text-xl font-semibold text-stone-50">Coaching markers for watch-based training</h2>
        <p className="mt-2 text-sm text-stone-500">Only needed if you train with heart rate or pace data. Leave blank otherwise.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Zone 2 ceiling (bpm)
            <input className={inputClass} onChange={(event) => update("zone2CeilingBpm", event.target.value)} type="number" value={form.zone2CeilingBpm} />
          </label>
          <label className={labelClass}>
            Threshold HR (bpm)
            <input className={inputClass} onChange={(event) => update("thresholdHrBpm", event.target.value)} type="number" value={form.thresholdHrBpm} />
          </label>
          <label className={labelClass}>
            Max HR (bpm)
            <input className={inputClass} onChange={(event) => update("maxHrBpm", event.target.value)} type="number" value={form.maxHrBpm} />
          </label>
          <label className={labelClass}>
            Threshold pace (sec/km)
            <input className={inputClass} onChange={(event) => update("thresholdPaceSecPerKm", event.target.value)} placeholder="e.g. 300 for 5:00/km" type="number" value={form.thresholdPaceSecPerKm} />
          </label>
        </div>
      </section>

      <section className="ink-panel rounded-lg p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Kaizen</p>
        <h2 className="mt-2 text-xl font-semibold text-stone-50">Daily refinements</h2>
        <div className="mt-5">
          <PracticesEditor onChange={setPractices} practices={practices} />
        </div>
      </section>

      <section className="ink-panel rounded-lg p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Goals</p>
        <h2 className="mt-2 text-xl font-semibold text-stone-50">Annual Misogi</h2>
        <div className="mt-5 grid gap-4">
          <label className={labelClass}>
            Challenge
            <input className={inputClass} onChange={(event) => update("misogiTitle", event.target.value)} value={form.misogiTitle} />
          </label>
          <label className={labelClass}>
            Why this matters
            <textarea className={`${inputClass} min-h-28 resize-y`} onChange={(event) => update("misogiWhy", event.target.value)} value={form.misogiWhy} />
          </label>
          <label className={labelClass}>
            Horizon date
            <input
              className={inputClass}
              inputMode="numeric"
              onChange={(event) => update("misogiDate", event.target.value)}
              placeholder="DD/MM/YYYY"
              value={form.misogiDate}
            />
          </label>
        </div>
      </section>

      <section className="ink-panel rounded-lg p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Integrations</p>
        <h2 className="mt-2 text-xl font-semibold text-stone-50">Connected training sources</h2>
        <div className="mt-5 grid gap-4">
          <div className="grid gap-3 lg:grid-cols-2">
            {form.connectedAccounts.map((account) => {
              const connected = account.status === "connected";
              const label = accountLabels[account.provider] ?? account.provider;

              return (
                <div className="rounded-md border border-stone-800 bg-stone-950 p-4" key={account.provider}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold text-stone-100">{label}</p>
                      <p className="mt-1 text-sm capitalize text-stone-500">{account.connectionHealth.replaceAll("_", " ")}</p>
                    </div>
                    <span className="rounded-md border border-stone-700 px-2 py-1 text-xs uppercase tracking-[0.12em] text-stone-400">
                      {connected ? "Connected" : "Ready"}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2 text-sm leading-6 text-stone-400">
                    <p>Total activities: {account.totalActivities}</p>
                    <p>Last sync: {formatDateTime(account.lastSyncAt)}</p>
                    <p>Last import: {formatDateTime(account.lastImportAt)}</p>
                    <p>
                      Historical path: {account.syncTotal ? `${account.syncImported} / ${account.syncTotal} activities imported` : "Waiting for first import"}
                    </p>
                    {account.latestJobStatus ? <p>Latest job: {account.latestJobStatus}</p> : null}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {connected ? (
                      <>
                        <button
                          className="inline-flex items-center justify-center gap-2 rounded-md border border-stone-700 px-3 py-2 text-sm font-semibold text-stone-100 transition hover:bg-stone-900 disabled:opacity-60"
                          disabled={saving}
                          onClick={() => syncProvider(account.provider)}
                          type="button"
                        >
                          <RefreshCcw size={15} />
                          Sync
                        </button>
                        <button
                          className="inline-flex items-center justify-center gap-2 rounded-md border border-stone-700 px-3 py-2 text-sm font-semibold text-stone-300 transition hover:bg-stone-900 disabled:opacity-60"
                          disabled={saving}
                          onClick={() => disconnectProvider(account.provider)}
                          type="button"
                        >
                          <Unplug size={15} />
                          Disconnect
                        </button>
                      </>
                    ) : (
                      <button
                        className="inline-flex items-center justify-center rounded-md bg-stone-100 px-3 py-2 text-sm font-semibold text-stone-950 transition hover:bg-white disabled:opacity-60"
                        disabled={saving}
                        onClick={() => connectProvider(account.provider)}
                        type="button"
                      >
                        {form.providerConfigured[account.provider] ? `Connect ${label}` : `Connect ${label} (demo)`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-400">
            Each user connects their own Garmin or Strava via OAuth. Tokens are encrypted per account — you never share credentials with other users. Demo connect only appears when the server has no OAuth app configured yet.
          </div>

          <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-400">
            OpenAI:{" "}
            {openAiUserConfigured
              ? "your saved key is configured"
              : form.openAiConfigured
                ? "server key is configured"
                : "not configured yet"}
            . Paste a key below and save settings to store it encrypted on your profile.
          </div>
          <label className={labelClass}>
            OpenAI API key
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <input
                className={inputClass}
                onChange={(event) => update("openAiKey", event.target.value)}
                placeholder={openAiUserConfigured ? "Saved — paste to replace" : "sk-..."}
                type="password"
                value={form.openAiKey}
              />
              <button
                className="inline-flex h-[50px] items-center justify-center gap-2 rounded-md border border-stone-700 px-4 text-sm font-semibold text-stone-100 transition hover:bg-stone-900 disabled:opacity-60"
                disabled={saving || !form.openAiKey.trim()}
                onClick={async () => {
                  setSaving(true);
                  setStatus(null);
                  const response = await fetch("/api/profile", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      name: form.name,
                      timezone: form.timezone,
                      lifeExpectancy: form.lifeExpectancy,
                      trainingPersona: form.trainingPersona,
                      openAiKey: form.openAiKey.trim(),
                    }),
                  });
                  const payload = await response.json().catch(() => ({}));
                  setSaving(false);
                  if (!response.ok) {
                    setStatus(payload.error ?? "Unable to save API key.");
                    return;
                  }
                  setOpenAiUserConfigured(true);
                  setForm((current) => ({ ...current, openAiKey: "" }));
                  setStatus("API key saved.");
                }}
                type="button"
              >
                Save key
              </button>
            </div>
          </label>
        </div>
      </section>

      {status ? <p className="text-sm leading-6 text-stone-400">{status}</p> : null}

      <div className="flex flex-wrap gap-3">
        <button
          className="inline-flex items-center justify-center gap-2 rounded-md bg-stone-100 px-5 py-3 text-sm font-semibold text-stone-950 transition hover:bg-white disabled:opacity-60"
          disabled={saving}
          onClick={save}
          type="button"
        >
          <Save size={17} />
          {saving ? "Saving..." : "Save settings"}
        </button>
        <button
          className="inline-flex items-center justify-center gap-2 rounded-md border border-stone-700 bg-stone-950 px-5 py-3 text-sm font-semibold text-stone-100 transition hover:bg-stone-900 disabled:opacity-60"
          disabled={saving}
          onClick={generateGuide}
          type="button"
        >
          <Sparkles size={17} />
          Generate guide
        </button>
      </div>
    </div>
  );
}
