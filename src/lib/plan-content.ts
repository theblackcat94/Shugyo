const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function extractTodayPractice(content: string, date = new Date()) {
  const today = WEEKDAYS[date.getDay()];
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const todayLine = lines.find((line) => {
    const lower = line.toLowerCase();
    return lower.startsWith(`${today.toLowerCase()}:`) || lower.startsWith(`${today.toLowerCase()} `);
  });

  if (todayLine) {
    return todayLine.replace(new RegExp(`^${today}\\s*:?\\s*`, "i"), "").trim();
  }

  const compact = lines.slice(0, 2).join(" ");
  return compact.length > 220 ? `${compact.slice(0, 217)}...` : compact;
}
