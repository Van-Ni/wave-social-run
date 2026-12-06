import { beforeEach, describe, expect, it } from "vitest";
import {
  hashPassword,
  verifyPassword,
  verifyPasswordTimingSafe,
  verifySignupCode,
} from "@/lib/password";
import {
  checkRateLimit,
  clearAllRateLimits,
  LOGIN_RATE_LIMIT,
  recordRateLimitHit,
  resetRateLimitKey,
} from "@/lib/rate-limit";
import {
  adminChangePasswordSchema,
  adminLoginSchema,
  adminRegisterSchema,
  normalizeEmail,
} from "@/lib/validations/auth.schema";

describe("Phase 3 Auth Unit Tests", () => {
  beforeEach(() => {
    clearAllRateLimits();
  });

  describe("email normalization and Zod schemas", () => {
    it("normalizes email with trim and lowercase", () => {
      expect(normalizeEmail("  Admin.WAVE@Example.COM  ")).toBe(
        "admin.wave@example.com",
      );
    });

    it("rejects register payload with short password or mismatched confirmation", () => {
      const shortPass = adminRegisterSchema.safeParse({
        name: "WAVE Admin",
        email: "admin@wave.run",
        password: "short",
        confirmPassword: "short",
        signupCode: "WAVE2026",
      });
      expect(shortPass.success).toBe(false);

      const mismatch = adminRegisterSchema.safeParse({
        name: "WAVE Admin",
        email: "admin@wave.run",
        password: "Password123!",
        confirmPassword: "Password456!",
        signupCode: "WAVE2026",
      });
      expect(mismatch.success).toBe(false);
    });

    it("rejects change password when new password matches current password", () => {
      const same = adminChangePasswordSchema.safeParse({
        currentPassword: "SamePassword123",
        newPassword: "SamePassword123",
        confirmNewPassword: "SamePassword123",
      });
      expect(same.success).toBe(false);
    });

    it("validates login schema cleanly", () => {
      expect(
        adminLoginSchema.safeParse({
          email: "admin@wave.run",
          password: "Password123!",
        }).success,
      ).toBe(true);

      expect(
        adminLoginSchema.safeParse({
          email: "invalid-email",
          password: "",
        }).success,
      ).toBe(false);
    });
  });

  describe("password hashing and constant-time signup code", () => {
    it("hashes password with bcrypt and never stores plaintext", async () => {
      const plain = "WaveStrongPass#2026";
      const hash = await hashPassword(plain);

      expect(hash).not.toBe(plain);
      expect(hash.startsWith("$2")).toBe(true);
      expect(await verifyPassword(plain, hash)).toBe(true);
      expect(await verifyPassword("WrongPassword", hash)).toBe(false);
      expect(await verifyPasswordTimingSafe(plain, null)).toBe(false);
    });

    it("verifies signup code in constant time regardless of length", () => {
      expect(verifySignupCode("WAVE-CODE-2026", "WAVE-CODE-2026")).toBe(true);
      expect(verifySignupCode("  WAVE-CODE-2026 ", "WAVE-CODE-2026")).toBe(
        true,
      );
      expect(verifySignupCode("wrong", "WAVE-CODE-2026")).toBe(false);
      expect(verifySignupCode("WAVE-CODE-2025", "WAVE-CODE-2026")).toBe(false);
    });
  });

  describe("basic serverless rate limiter", () => {
    it("blocks after reaching max failed attempts and resets on success", () => {
      const key = "login:ip-email:127.0.0.1:admin@wave.run";
      const now = 1_700_000_000_000;

      for (let i = 0; i < LOGIN_RATE_LIMIT.limit; i++) {
        expect(checkRateLimit(key, LOGIN_RATE_LIMIT, now + i * 1000).allowed).toBe(
          true,
        );
        recordRateLimitHit(key, LOGIN_RATE_LIMIT, now + i * 1000);
      }

      const blocked = checkRateLimit(key, LOGIN_RATE_LIMIT, now + 10_000);
      expect(blocked.allowed).toBe(false);
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

      resetRateLimitKey(key);
      expect(checkRateLimit(key, LOGIN_RATE_LIMIT, now + 11_000).allowed).toBe(
        true,
      );
    });
  });
});

