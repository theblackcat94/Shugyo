const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type PracticeSchedule = {
  id: string;
  title: string;
  scheduleType: string;
  scheduleDays: string | null;
  timesPerWeek: number | null;
};

export function isPracticeDueToday(practice: PracticeSchedule, date = new Date()) {
  const day = date.getDay();

  if (practice.scheduleType === "daily") {
    return true;
  }

  if (practice.scheduleType === "weekdays") {
    const days = (practice.scheduleDays ?? "")
      .split(",")
      .filter(Boolean)
      .map((value) => Number(value));

    return days.includes(day);
  }

  if (practice.scheduleType === "times_per_week") {
    const target = practice.timesPerWeek ?? 3;
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - day);
    weekStart.setHours(0, 0, 0, 0);

    const dayIndex = day;
    const slots = distributeWeeklySlots(target);

    return slots.includes(dayIndex);
  }

  return false;
}

function distributeWeeklySlots(timesPerWeek: number) {
  const spacing = Math.floor(7 / timesPerWeek);
  const slots: number[] = [];

  for (let index = 0; index < timesPerWeek; index += 1) {
    slots.push(Math.min(6, 1 + index * Math.max(1, spacing)));
  }

  return slots;
}

export function practicesDueToday(practices: PracticeSchedule[], date = new Date()) {
  return practices.filter((practice) => isPracticeDueToday(practice, date));
}

export function weekdayName(date = new Date()) {
  return WEEKDAYS[date.getDay()];
}
