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
  isValidLocationMapUrl,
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

    it("accepts valid Google Maps URLs and rejects invalid or non-Maps links", () => {
      expect(isValidLocationMapUrl("")).toBe(true);
      expect(
        isValidLocationMapUrl("https://maps.app.goo.gl/abc123XYZ"),
      ).toBe(true);
      expect(isValidLocationMapUrl("https://goo.gl/maps/abc123XYZ")).toBe(true);
      expect(
        isValidLocationMapUrl(
          "https://www.google.com/maps/place/ONUS+Private+Fitness/@16.03,108.22,17z",
        ),
      ).toBe(true);
      expect(
        isValidLocationMapUrl("https://www.google.com.vn/maps?q=16.03,108.22"),
      ).toBe(true);
      expect(
        isValidLocationMapUrl("https://maps.google.com/?q=16.03,108.22"),
      ).toBe(true);
      expect(isValidLocationMapUrl("https://g.page/onus-danang?share")).toBe(
        true,
      );
      expect(isValidLocationMapUrl("https://share.google/xyz123")).toBe(true);

      expect(isValidLocationMapUrl("javascript:alert(1)")).toBe(false);
      expect(isValidLocationMapUrl("9 Dao Xanh 3, Da Nang")).toBe(false);
      expect(isValidLocationMapUrl("https://example.com/maps")).toBe(false);
      expect(isValidLocationMapUrl("https://www.google.com/search?q=map")).toBe(
        false,
      );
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
      bannerUrl: "/images/wave-hero-banner.jpg",
    };

    it("accepts valid event input without requiring open/close dates", () => {
      const res = createEventSchema.safeParse(validBase);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.locationMapUrl).toBeNull();
      }
    });

    it("parses optional locationMapUrl and rejects non-Google-Maps URLs", () => {
      const valid = createEventSchema.safeParse({
        ...validBase,
        locationMapUrl: "  https://maps.app.goo.gl/abc123  ",
      });
      expect(valid.success).toBe(true);
      if (valid.success) {
        expect(valid.data.locationMapUrl).toBe("https://maps.app.goo.gl/abc123");
      }

      const invalid = createEventSchema.safeParse({
        ...validBase,
        locationMapUrl: "https://example.com/not-google-maps",
      });
      expect(invalid.success).toBe(false);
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
  });

  describe("computeRegistrationAvailability & remainingSlots", () => {
    const base = {
      status: "PUBLISHED" as const,
      registrationEnabled: true,
      eventDate: new Date("2026-12-20T05:30:00+07:00"),
      capacity: 100,
      confirmedCount: 50,
    };

    it("computes CLOSED for DRAFT, ARCHIVED, manually disabled, or missing eventDate", () => {
      expect(
        computeRegistrationAvailability({ ...base, status: "DRAFT" }),
      ).toBe("CLOSED");
      expect(
        computeRegistrationAvailability({ ...base, status: "ARCHIVED" }),
      ).toBe("CLOSED");
      expect(
        computeRegistrationAvailability({
          ...base,
          registrationEnabled: false,
        }),
      ).toBe("CLOSED");
      expect(
        computeRegistrationAvailability({ ...base, eventDate: null }),
      ).toBe("CLOSED");
    });

    it("computes SOLD_OUT, OPEN and remaining slots accurately", () => {
      expect(
        computeRegistrationAvailability({ ...base, confirmedCount: 100 }),
      ).toBe("SOLD_OUT");
      expect(computeRegistrationAvailability(base)).toBe("OPEN");

      expect(computeRemainingSlots(100, 78)).toBe(22);
      expect(computeRemainingSlots(100, 120)).toBe(0);
    });
  });
});

