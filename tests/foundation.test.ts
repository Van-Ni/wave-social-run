import { describe, expect, it } from "vitest";
import {
  DISPLAY_TIMEZONE,
  formatVietnamDate,
  formatVietnamDateTime,
  formatVietnamIsoDate,
  toUtcIsoString,
} from "@/lib/date";
import { parseServerEnv } from "@/lib/env";
import { cn } from "@/lib/utils";

describe("Phase 1 Foundation Utilities", () => {
  describe("date helpers (UTC storage -> Asia/Ho_Chi_Minh display)", () => {
    it("uses Asia/Ho_Chi_Minh as display timezone", () => {
      expect(DISPLAY_TIMEZONE).toBe("Asia/Ho_Chi_Minh");
    });

    it("converts UTC timestamp across midnight into Vietnam time (+07:00)", () => {
      const utcDate = new Date("2026-03-14T22:30:00.000Z");

      expect(toUtcIsoString(utcDate)).toBe("2026-03-14T22:30:00.000Z");
      expect(formatVietnamDate(utcDate)).toBe("15/03/2026");
      expect(formatVietnamDateTime(utcDate)).toBe("15/03/2026 05:30");
      expect(formatVietnamIsoDate(utcDate)).toBe("2026-03-15");
    });

    it("throws on invalid date input", () => {
      expect(() => formatVietnamDate("not-a-date")).toThrow(
        "Invalid date value",
      );
    });
  });

  describe("server environment validation", () => {
    it("accepts valid Neon PostgreSQL URLs, AUTH_SECRET, and ADMIN_SIGNUP_CODE", () => {
      const env = parseServerEnv({
        DATABASE_URL:
          "postgresql://user:pass@ep-example-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require",
        DIRECT_URL:
          "postgresql://user:pass@ep-example.ap-southeast-1.aws.neon.tech/neondb?sslmode=require",
        AUTH_SECRET: "a".repeat(32),
        ADMIN_SIGNUP_CODE: "WAVE2026",
      });

      expect(env.DATABASE_URL).toContain("postgresql://");
      expect(env.DIRECT_URL).toContain("postgresql://");
      expect(env.AUTH_SECRET).toHaveLength(32);
      expect(env.ADMIN_SIGNUP_CODE).toBe("WAVE2026");
    });

    it("rejects missing or non-PostgreSQL env variables without exposing values", () => {
      expect(() =>
        parseServerEnv({
          DATABASE_URL: "mysql://user:secret-password@localhost/db",
          DIRECT_URL: "http://not-postgres.local/db",
          AUTH_SECRET: "short",
          ADMIN_SIGNUP_CODE: "",
        }),
      ).toThrow(
        /Invalid or missing server environment variables: DATABASE_URL, DIRECT_URL, AUTH_SECRET, ADMIN_SIGNUP_CODE/,
      );
    });
  });

  describe("cn utility", () => {
    it("merges conditional and conflicting Tailwind classes cleanly", () => {
      expect(cn("px-2 py-1", false && "hidden", "px-4")).toBe("py-1 px-4");
    });
  });
});

