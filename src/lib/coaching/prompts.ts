import { withGuidePersona } from "@/lib/ai-persona";

export type CoachingMode =
  | "weekly_plan"
  | "session_reflection"
  | "recovery_terrain"
  | "monday_review"
  | "ask_your_data"
  | "misogi_preparation"
  | "morning_path";

export const COACHING_MODE_TASKS: Record<CoachingMode, string> = {
  weekly_plan:
    "Create a concise weekly practice guide. Include one line per day (Monday through Sunday), one weekly refinement focus, a brief Misogi preparation note, and gentle cautions. Respect hard-locked weekly time blocks — never schedule training that overlaps them. Use appcontext language throughout.",
  session_reflection:
    "After a recent practice, give an honest session reflection. Verdict first in under 200 words. Quote specific numbers from context when available; say what is missing when not. No shame or hype.",
  recovery_terrain:
    "Assess recovery terrain for today. Respond with HOLD, CONTINUE WITH CARE, or RETURN TO THE PRACTICE — then one paragraph explaining why using sleep, HRV, and recent practice signals. Never alarmist.",
  monday_review:
    "Begin the week with a Kaizen reflection. Compare last week to prior context when available. Shape the week ahead in under 250 words. End with one refinement focus.",
  ask_your_data:
    "Answer the user's experimental question about their own patterns using only the provided data. Be curious and reflective, not prescriptive. Admit uncertainty when data is thin.",
  misogi_preparation:
    "Focus on Misogi preparation. Success is secondary; growth and preparation are primary. Offer 3–4 preparation practices without checklist gamification.",
  morning_path:
    "Write today's quiet path note for the Practice page. Format exactly:\nTODAY: one line\nWHY: one line\nSHIFTED: one line or 'unchanged'\nWEEK: one line skeleton\nRespect all hard-locked weekly time blocks — never suggest practice that overlaps them.\nUse calm Path Guide voice.",
};

export function coachingPrompt(mode: CoachingMode, contextJson: string, userPrompt?: string) {
  const task = COACHING_MODE_TASKS[mode];
  const extra = userPrompt ? `\n\nUser input:\n${userPrompt}` : "";

  return withGuidePersona(`${task}\n\nContext:\n${contextJson}${extra}`);
}
