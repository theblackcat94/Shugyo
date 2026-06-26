import { datePartsFromDMY } from "@/lib/dates";

export const demoUser = {
  name: "Zach",
  dob: "18/09/1991",
  heightCm: 184,
  weightKg: 86.4,
  lifeExpectancy: 85,
};

export const sleepTrend = [
  { day: "Mon", hours: 7.4, recovery: 82, hrv: 61 },
  { day: "Tue", hours: 6.8, recovery: 76, hrv: 55 },
  { day: "Wed", hours: 8.1, recovery: 89, hrv: 66 },
  { day: "Thu", hours: 6.2, recovery: 68, hrv: 48 },
  { day: "Fri", hours: 7.7, recovery: 84, hrv: 63 },
  { day: "Sat", hours: 7.0, recovery: 79, hrv: 58 },
  { day: "Sun", hours: 8.4, recovery: 91, hrv: 69 },
];

export const activities = [
  { sport: "Ride", title: "Tempo hills", day: "Wed", duration: 82, load: 74, intensity: "Hard" },
  { sport: "Gym", title: "Upper strength", day: "Thu", duration: 54, load: 46, intensity: "Moderate" },
  { sport: "Run", title: "Easy aerobic", day: "Fri", duration: 36, load: 28, intensity: "Easy" },
  { sport: "Ride", title: "Long coastal ride", day: "Sat", duration: 156, load: 88, intensity: "Hard" },
];

export const meals = [
  { name: "Greek yoghurt, berries, honey", calories: 430, protein: 38, carbs: 52, fat: 8 },
  { name: "Chicken rice bowl", calories: 720, protein: 58, carbs: 82, fat: 16 },
  { name: "Salmon, potato, greens", calories: 680, protein: 49, carbs: 58, fat: 24 },
];

export const routines = [
  { day: "Wednesday", label: "Cycling intervals", rule: "No heavy run Tuesday or Wednesday morning" },
  { day: "Saturday", label: "Long ride", rule: "Protect Friday sleep and avoid heavy legs" },
  { day: "Monday", label: "Gym lower", rule: "Keep Tuesday aerobic only if HRV is low" },
  { day: "Thursday", label: "Gym upper", rule: "Compatible with Friday easy run" },
];

export const goalStack = [
  {
    title: "Annual Misogi",
    target: "240km ride before sunrise-to-sunset cutoff",
    horizon: "142 days of preparation",
    pressure: "A yearly trial",
    status: "Summit in view",
  },
  {
    title: "Body composition",
    target: "Drop to 82kg without losing strength",
    horizon: "12 week refinement",
    pressure: "Food and sleep shape the practice",
    status: "Being refined",
  },
  {
    title: "Strength floor",
    target: "Keep two gym days under fatigue",
    horizon: "Weekly rhythm",
    pressure: "Strength maintained quietly",
    status: "Protected",
  },
  {
    title: "Sleep discipline",
    target: "Average 7.5h across the week",
    horizon: "Nightly return",
    pressure: "Recovery is a discipline",
    status: "7.4h avg",
  },
];

export const trainingStyles = [
  { label: "Cyclist", detail: "Protect Wednesday intervals and Saturday long ride." },
  { label: "Hybrid athlete", detail: "Maintain lifting while building aerobic volume." },
  { label: "Weight cut", detail: "Use nutrition targets without wrecking recovery." },
  { label: "Annual Misogi", detail: "Build toward the yearly trial through daily practice." },
];

export const lifestyleSignals = [
  { label: "Sleep", value: "7.4h avg", impact: "Keep today's training steady" },
  { label: "HRV", value: "69ms", impact: "Key ride remains part of the path" },
  { label: "Calendar", value: "2 late meetings", impact: "Move strength work earlier" },
  { label: "Stress", value: "Moderate", impact: "Keep the work clean" },
  { label: "Nutrition", value: "145g protein", impact: "Nourish recovery by dinner" },
  { label: "Soreness", value: "Quads heavy", impact: "Run stays easy" },
];

export const hourlyPlan = [
  { time: "05:45", block: "Wake, weigh in, 500ml water", reason: "Begin with a clear record." },
  { time: "06:15", block: "Mobility + easy walk", reason: "Low cost movement before work." },
  { time: "07:00", block: "Protein breakfast", reason: "Cut phase without morning hunger spike." },
  { time: "12:30", block: "Lunch: rice bowl, 55g protein", reason: "Fuel afternoon work and evening training." },
  { time: "17:45", block: "Training practice", reason: "Session changes based on sleep and cycling proximity." },
  { time: "20:30", block: "Reflection + food log", reason: "Close the loop before tomorrow is shaped." },
  { time: "21:45", block: "Screens off, sleep protected", reason: "Saturday ride is won on Friday night." },
];

export const adaptationRules = [
  "If sleep drops below 7h, remove intensity before adding motivation.",
  "If HRV is down two days in a row, keep the habit but reduce the load.",
  "If a key cycling day is within 24h, no heavy run or leg-dominant gym.",
  "If nutrition misses protein by 40g+, adjust dinner before changing training.",
  "If the Misogi horizon feels distant, simplify the next practice.",
];

export const friends = [
  { name: "Mia", status: "Training for UTA 50", signal: "Returned to the path eight times recently", shared: "shared pursuits + training" },
  { name: "Jon", status: "Back into Zone 2", signal: "3 rides this week", shared: "shared training" },
  { name: "Ari", status: "Refining nourishment", signal: "Protein practice held most days", shared: "shared nutrition + pursuits" },
];

export const weeklyPlan = [
  { day: "Mon", focus: "Lower strength", detail: "Heavy gym, posterior chain, 45-60 min. Finish with mobility." },
  { day: "Tue", focus: "Recovery run", detail: "Easy 30 min only. Keep legs fresh before Wednesday cycling." },
  { day: "Wed", focus: "Cycling intervals", detail: "Key ride. Fuel before, no extra intensity after." },
  { day: "Thu", focus: "Upper strength", detail: "Moderate gym. Add core and shoulder stability." },
  { day: "Fri", focus: "Sleep protected", detail: "Walk, stretch, early night. Prepare for Saturday long ride." },
  { day: "Sat", focus: "Long ride", detail: "Endurance priority. Eat 60-80g carbs per hour." },
  { day: "Sun", focus: "Reset", detail: "Meal prep, light walk, plan next week from sleep/recovery data." },
];

export function lifeStats(dob: string, expectancyYears: number) {
  const parts = datePartsFromDMY(dob);
  const birth = parts
    ? new Date(parts.year, parts.month - 1, parts.day)
    : new Date(`${dob}T00:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const death = new Date(birth);
  death.setFullYear(birth.getFullYear() + expectancyYears);
  const dayMs = 24 * 60 * 60 * 1000;
  const lived = Math.max(0, Math.floor((today.getTime() - birth.getTime()) / dayMs));
  const total = Math.max(1, Math.floor((death.getTime() - birth.getTime()) / dayMs));
  return {
    lived,
    remaining: Math.max(0, total - lived),
    total,
    percent: Math.min(100, Math.round((lived / total) * 100)),
  };
}
