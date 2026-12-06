import type { EventStatus } from "@prisma/client";

export type RegistrationAvailability =
  | "NOT_OPEN"
  | "OPEN"
  | "SOLD_OUT"
  | "CLOSED";

export interface RegistrationAvailabilityInput {
  status: EventStatus;
  registrationEnabled: boolean;
  eventDate: Date | null;
  registrationOpenAt: Date | null;
  registrationCloseAt: Date | null;
  capacity: number;
  confirmedCount: number;
}

/**
 * Pure reusable calculation for Registration Availability derived strictly
 * from persisted database fields and current server time (UTC).
 */
export function computeRegistrationAvailability(
  input: RegistrationAvailabilityInput,
  now: Date = new Date(),
): RegistrationAvailability {
  if (input.status !== "PUBLISHED") {
    return "CLOSED";
  }

  if (!input.registrationEnabled) {
    return "CLOSED";
  }

  if (
    !input.eventDate ||
    !input.registrationOpenAt ||
    !input.registrationCloseAt
  ) {
    return "CLOSED";
  }

  if (now.getTime() > input.registrationCloseAt.getTime()) {
    return "CLOSED";
  }

  if (now.getTime() < input.registrationOpenAt.getTime()) {
    return "NOT_OPEN";
  }

  if (input.confirmedCount >= input.capacity) {
    return "SOLD_OUT";
  }

  return "OPEN";
}

export function computeRemainingSlots(
  capacity: number,
  confirmedCount: number,
): number {
  return Math.max(0, capacity - confirmedCount);
}

/**
 * Generates a URL-safe lowercase kebab-case slug from an event title,
 * properly folding Vietnamese diacritics and đ/Đ.
 */
export function slugifyEventTitle(title: string): string {
  return title
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
}

/**
 * Allows either absolute http(s) URLs or safe static paths under /images/.
 */
export function isValidBannerUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  if (trimmed.startsWith("/")) {
    return (
      trimmed.startsWith("/images/") &&
      !trimmed.includes("..") &&
      !trimmed.startsWith("//")
    );
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

