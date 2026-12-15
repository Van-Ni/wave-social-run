export const DISPLAY_TIMEZONE = "Asia/Ho_Chi_Minh";

function toDate(value: Date | string): Date {
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid date value");
  }
  return parsed;
}

function getVietnamParts(date: Date): Record<string, string> {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: DISPLAY_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") {
      parts[part.type] = part.value;
    }
  }
  return parts;
}

const LOCAL_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/**
 * Parses either an ISO timestamp with explicit timezone offset/Z or a
 * `datetime-local` string (`YYYY-MM-DDTHH:mm`) interpreted in `Asia/Ho_Chi_Minh` (+07:00).
 * Never depends on the server's OS timezone.
 */
export function parseVietnamDateTimeInput(input: string): Date {
  const trimmed = input.trim();
  const localMatch = LOCAL_DATETIME_REGEX.exec(trimmed);

  if (localMatch) {
    const year = Number(localMatch[1]);
    const month = Number(localMatch[2]);
    const day = Number(localMatch[3]);
    const hour = Number(localMatch[4]);
    const minute = Number(localMatch[5]);
    const second = Number(localMatch[6] ?? "0");

    if (
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > 31 ||
      hour > 23 ||
      minute > 59 ||
      second > 59
    ) {
      throw new Error("Invalid date value");
    }

    const iso = `${localMatch[1]}-${localMatch[2]}-${localMatch[3]}T${localMatch[4]}:${localMatch[5]}:${String(second).padStart(2, "0")}+07:00`;
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error("Invalid date value");
    }

    // Verify calendar date did not roll over (e.g. 2026-02-31 -> March 3).
    const parts = getVietnamParts(parsed);
    if (
      Number(parts.year) !== year ||
      Number(parts.month) !== month ||
      Number(parts.day) !== day
    ) {
      throw new Error("Invalid date value");
    }

    return parsed;
  }

  return toDate(trimmed);
}

/**
 * Combines separate HTML date (`YYYY-MM-DD`) and time (`HH:mm`) inputs
 * in `Asia/Ho_Chi_Minh` timezone and returns a UTC Date instance.
 */
export function combineVietnamDateAndTime(
  dateStr: string,
  timeStr: string,
): Date {
  return parseVietnamDateTimeInput(`${dateStr.trim()}T${timeStr.trim()}`);
}

/**
 * Returns an ISO 8601 UTC string suitable for storage and serialization.
 */
export function toUtcIsoString(value: Date | string): string {
  return toDate(value).toISOString();
}

/**
 * Formats a UTC date as DD/MM/YYYY in Asia/Ho_Chi_Minh timezone.
 */
export function formatVietnamDate(value: Date | string): string {
  const p = getVietnamParts(toDate(value));
  return `${p.day}/${p.month}/${p.year}`;
}

/**
 * Formats a UTC date as DD/MM/YYYY HH:mm in Asia/Ho_Chi_Minh timezone.
 */
export function formatVietnamDateTime(value: Date | string): string {
  const p = getVietnamParts(toDate(value));
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

/**
 * Formats a UTC date as YYYY-MM-DD in Asia/Ho_Chi_Minh timezone
 * (used for date grouping, HTML date inputs, and Excel export file naming).
 */
export function formatVietnamIsoDate(value: Date | string): string {
  const p = getVietnamParts(toDate(value));
  return `${p.year}-${p.month}-${p.day}`;
}

export function formatVietnamTimeInput(
  value: Date | string | null | undefined,
): string {
  if (!value) return "";
  const p = getVietnamParts(toDate(value));
  return `${p.hour}:${p.minute}`;
}

export function formatVietnamDateInput(
  value: Date | string | null | undefined,
): string {
  if (!value) return "";
  return formatVietnamIsoDate(value);
}

export function formatVietnamDateTimeInput(
  value: Date | string | null | undefined,
): string {
  if (!value) return "";
  const p = getVietnamParts(toDate(value));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

function formatGoogleCalendarUtcStamp(date: Date): string {
  const iso = date.toISOString();
  return `${iso.slice(0, 4)}${iso.slice(5, 7)}${iso.slice(8, 10)}T${iso.slice(11, 13)}${iso.slice(14, 16)}${iso.slice(17, 19)}Z`;
}

export interface GoogleCalendarEventInput {
  title: string;
  startDate: Date | string;
  durationMinutes?: number;
  location?: string | null;
  details?: string | null;
}

/**
 * Builds a pre-filled Google Calendar event creation URL (Solution 2 — 1-tap save,
 * no runner OAuth or email service required) displayed in Asia/Ho_Chi_Minh timezone.
 */
export function buildGoogleCalendarEventUrl({
  title,
  startDate,
  durationMinutes = 120,
  location,
  details,
}: GoogleCalendarEventInput): string {
  const start = toDate(startDate);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title.trim(),
    dates: `${formatGoogleCalendarUtcStamp(start)}/${formatGoogleCalendarUtcStamp(end)}`,
    ctz: DISPLAY_TIMEZONE,
  });

  const cleanLocation = location?.trim();
  if (cleanLocation) {
    params.set("location", cleanLocation);
  }

  const cleanDetails = details?.trim();
  if (cleanDetails) {
    params.set("details", cleanDetails);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
