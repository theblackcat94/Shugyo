function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function formatDateDMY(value?: Date | string | null) {
  if (!value) {
    return "";
  }

  if (typeof value === "string" && /^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    return value;
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function parseDateOnly(value?: string | null) {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  const dmy = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const ymd = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  const day = dmy ? Number(dmy[1]) : ymd ? Number(ymd[3]) : NaN;
  const month = dmy ? Number(dmy[2]) : ymd ? Number(ymd[2]) : NaN;
  const year = dmy ? Number(dmy[3]) : ymd ? Number(ymd[1]) : NaN;

  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function datePartsFromDMY(value: string) {
  const parsed = parseDateOnly(value);

  if (!parsed) {
    return null;
  }

  return {
    day: parsed.getUTCDate(),
    month: parsed.getUTCMonth() + 1,
    year: parsed.getUTCFullYear(),
  };
}
