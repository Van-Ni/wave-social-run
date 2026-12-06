import { describe, expect, it } from "vitest";
import {
  combineVietnamDateAndTime,
  formatVietnamDateInput,
  formatVietnamDateTime,
  formatVietnamDateTimeInput,
  formatVietnamTimeInput,
  parseVietnamDateTimeInput,
} from "@/lib/date";
import {
  computeRegistrationAvailability,
  computeRemainingSlots,
  isValidBannerUrl,
  slugifyEventTitle,
} from "@/lib/events";
import { createEventSchema } from "@/lib/validations/event.schema";

describe("Phase 4 Event Management Unit Tests", () => {
  describe("Vietnam timezone parsing and formatting (UTC <-> Asia/Ho_Chi_Minh)", () => {
    it("parses datetime-local as Asia/Ho_Chi_Minh (+07:00) and stores as UTC", () => {
      const utc = parseVietnamDateTimeInput("2026-12-20T05:30");
      expect(utc.toISOString()).toBe("2026-12-19T22:30:00.000Z");
      expect(formatVietnamDateTime(utc)).toBe("20/12/2026 05:30");
      expect(formatVietnamDateInput(utc)).toBe("2026-12-20");
      expect(formatVietnamTimeInput(utc)).toBe("05:30");
      expect(formatVietnamDateTimeInput(utc)).toBe("2026-12-20T05:30");
    });

    it("combines date and time inputs cleanly in ICT and rejects invalid calendar dates", () => {
      const combined = combineVietnamDateAndTime("2026-12-20", "05:30");
      expect(combined.toISOString()).toBe("2026-12-19T22:30:00.000Z");

      expect(() => parseVietnamDateTimeInput("2026-02-31T05:30")).toThrow(
        "Invalid date value",
      );
    });
  });

  describe("slugify & banner URL validation", () => {
    it("generates clean kebab-case slugs from Vietnamese titles", () => {
      expect(slugifyEventTitle("WAVE Social Run — ONUS Đà Nẵng 20.12")).toBe(
        "wave-social-run-onus-da-nang-20-12",
      );
    });

    it("accepts http(s) URLs and safe /images/ paths, rejects unsafe protocols", () => {
      expect(isValidBannerUrl("https://example.com/banner.jpg")).toBe(true);
      expect(isValidBannerUrl("/images/wave-hero-banner.jpg")).toBe(true);
      expect(isValidBannerUrl("javascript:alert(1)")).toBe(false);
      expect(isValidBannerUrl("/images/../secret.txt")).toBe(false);
      expect(isValidBannerUrl("//evil.com/x.png")).toBe(false);
    });
  });

  describe("createEventSchema validation rules", () => {
    const validBase = {
      title: "WAVE Social Run — ONUS Danang",
      slug: "wave-social-run-onus",
      description: "5KM Social Run",
      location: "ONUS Private Fitness, Da Nang",
      eventDate: "2026-12-20T05:30",
      capacity: 100,
      registrationOpenAt: "2026-12-01T09:00",
      registrationCloseAt: "2026-12-18T23:59",
      bannerUrl: "/images/wave-hero-banner.jpg",
    };

    it("accepts valid event input", () => {
      const res = createEventSchema.safeParse(validBase);
      expect(res.success).toBe(true);
    });

    it("rejects missing required fields and non-positive or decimal capacity", () => {
      expect(
        createEventSchema.safeParse({ ...validBase, title: "" }).success,
      ).toBe(false);
      expect(
        createEventSchema.safeParse({ ...validBase, capacity: 0 }).success,
      ).toBe(false);
      expect(
        createEventSchema.safeParse({ ...validBase, capacity: -10 }).success,
      ).toBe(false);
      expect(
        createEventSchema.safeParse({ ...validBase, capacity: 12.5 }).success,
      ).toBe(false);
    });

    it("rejects invalid registration period (open >= close or close > eventDate)", () => {
      expect(
        createEventSchema.safeParse({
          ...validBase,
          registrationOpenAt: "2026-12-19T10:00",
          registrationCloseAt: "2026-12-18T10:00",
        }).success,
      ).toBe(false);

      expect(
        createEventSchema.safeParse({
          ...validBase,
          registrationCloseAt: "2026-12-20T06:00",
        }).success,
      ).toBe(false);
    });
  });

  describe("computeRegistrationAvailability & remainingSlots", () => {
    const base = {
      status: "PUBLISHED" as const,
      registrationEnabled: true,
      eventDate: new Date("2026-12-20T05:30:00+07:00"),
      registrationOpenAt: new Date("2026-12-10T09:00:00+07:00"),
      registrationCloseAt: new Date("2026-12-19T23:59:00+07:00"),
      capacity: 100,
      confirmedCount: 50,
    };

    it("computes CLOSED for DRAFT, ARCHIVED, disabled, missing schedule, or expired deadline", () => {
      const mid = new Date("2026-12-15T10:00:00+07:00");
      expect(
        computeRegistrationAvailability({ ...base, status: "DRAFT" }, mid),
      ).toBe("CLOSED");
      expect(
        computeRegistrationAvailability({ ...base, status: "ARCHIVED" }, mid),
      ).toBe("CLOSED");
      expect(
        computeRegistrationAvailability(
          { ...base, registrationEnabled: false },
          mid,
        ),
      ).toBe("CLOSED");
      expect(
        computeRegistrationAvailability({ ...base, eventDate: null }, mid),
      ).toBe("CLOSED");
      expect(
        computeRegistrationAvailability(
          base,
          new Date("2026-12-20T00:00:00+07:00"),
        ),
      ).toBe("CLOSED");
    });

    it("computes NOT_OPEN, SOLD_OUT, OPEN and remaining slots accurately", () => {
      expect(
        computeRegistrationAvailability(
          base,
          new Date("2026-12-09T09:00:00+07:00"),
        ),
      ).toBe("NOT_OPEN");

      const mid = new Date("2026-12-15T10:00:00+07:00");
      expect(
        computeRegistrationAvailability({ ...base, confirmedCount: 100 }, mid),
      ).toBe("SOLD_OUT");
      expect(computeRegistrationAvailability(base, mid)).toBe("OPEN");

      expect(computeRemainingSlots(100, 78)).toBe(22);
      expect(computeRemainingSlots(100, 120)).toBe(0);
    });
  });
});

