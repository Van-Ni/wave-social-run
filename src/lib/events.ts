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
  registrationOpenAt?: Date | null;
  registrationCloseAt?: Date | null;
  capacity: number;
  confirmedCount: number;
}

/**
 * Pure reusable calculation for Registration Availability derived strictly
 * from persisted database fields:
 * - OPEN when PUBLISHED, manually enabled, has eventDate, and slots remain
 * - SOLD_OUT when confirmedCount >= capacity
 * - CLOSED otherwise (DRAFT, ARCHIVED, manually closed, or missing eventDate)
 */
export function computeRegistrationAvailability(
  input: RegistrationAvailabilityInput,
): RegistrationAvailability {
  if (input.status !== "PUBLISHED") {
    return "CLOSED";
  }

  if (!input.registrationEnabled) {
    return "CLOSED";
  }

  if (!input.eventDate) {
    return "CLOSED";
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

const GOOGLE_MAPS_HOST_PATTERN =
  /^(?:maps\.app\.goo\.gl|g\.page|share\.google|(?:www\.)?maps\.google\.[a-z.]+)$/i;
const GOOGLE_ROOT_HOST_PATTERN = /^(?:www\.)?google\.[a-z.]+$/i;

/**
 * Validates optional Google Maps URLs (maps.app.goo.gl, goo.gl/maps,
 * google.* /maps, maps.google.*, g.page, share.google) using http(s) only.
 */
export function isValidLocationMapUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.toLowerCase();

    if (GOOGLE_MAPS_HOST_PATTERN.test(hostname)) {
      return true;
    }

    if (hostname === "goo.gl") {
      return pathname === "/maps" || pathname.startsWith("/maps/");
    }

    if (GOOGLE_ROOT_HOST_PATTERN.test(hostname)) {
      return pathname === "/maps" || pathname.startsWith("/maps/");
    }

    return false;
  } catch {
    return false;
  }
}

