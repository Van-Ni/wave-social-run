import { existsSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  authenticateAdmin,
  changeAdminPassword,
  registerAdmin,
  verifyActiveAdminSession,
} from "@/services/auth.service";

function loadLocalEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

loadLocalEnv();

const hasDevDatabase =
  Boolean(process.env.DATABASE_URL) &&
  Boolean(process.env.AUTH_SECRET) &&
  Boolean(process.env.ADMIN_SIGNUP_CODE);

describe.skipIf(!hasDevDatabase)(
  "Phase 3 Auth Integration Tests (Development DB)",
  () => {
    const testEmail = `phase3-test-${Date.now()}@wave-test.local`;
    const initialPassword = "WaveInitialPass#123";
    const updatedPassword = "WaveUpdatedPass#456";
    let createdAdminId = "";

    beforeAll(() => {
      loadLocalEnv();
    });

    afterAll(async () => {
      if (createdAdminId) {
        await db.admin
          .deleteMany({ where: { id: createdAdminId } })
          .catch(() => undefined);
      } else {
        await db.admin
          .deleteMany({ where: { email: testEmail } })
          .catch(() => undefined);
      }
      await db.$disconnect();
    });

    it("rejects registration with an invalid signup code", async () => {
      await expect(
        registerAdmin({
          name: "Unauthorized Person",
          email: `wrong-code-${Date.now()}@wave-test.local`,
          password: initialPassword,
          confirmPassword: initialPassword,
          signupCode: "DEFINITELY-WRONG-CODE",
        }),
      ).rejects.toMatchObject({
        code: "INVALID_SIGNUP_CODE",
        status: 403,
      } satisfies Partial<AppError>);
    });

    it("registers an admin, normalizes email, hashes password, and blocks duplicate emails", async () => {
      const signupCode = process.env.ADMIN_SIGNUP_CODE!;
      const created = await registerAdmin({
        name: "Phase 3 Test Admin",
        email: `  ${testEmail.toUpperCase()}  `,
        password: initialPassword,
        confirmPassword: initialPassword,
        signupCode,
      });

      createdAdminId = created.id;
      expect(created.email).toBe(testEmail);
      expect("passwordHash" in created).toBe(false);

      const stored = await db.admin.findUnique({ where: { id: created.id } });
      expect(stored).not.toBeNull();
      expect(stored?.passwordHash).not.toBe(initialPassword);
      expect(stored?.sessionVersion).toBe(1);

      await expect(
        registerAdmin({
          name: "Duplicate Admin",
          email: testEmail.toUpperCase(),
          password: initialPassword,
          confirmPassword: initialPassword,
          signupCode,
        }),
      ).rejects.toMatchObject({
        code: "DUPLICATE_EMAIL",
        status: 409,
      } satisfies Partial<AppError>);
    });

    it("authenticates valid credentials and rejects wrong password or unknown email identically", async () => {
      const valid = await authenticateAdmin(
        ` ${testEmail.toUpperCase()} `,
        initialPassword,
      );
      expect(valid).toEqual({
        id: createdAdminId,
        name: "Phase 3 Test Admin",
        email: testEmail,
        sessionVersion: 1,
      });

      expect(await authenticateAdmin(testEmail, "WrongPass#999")).toBeNull();
      expect(
        await authenticateAdmin("nonexistent@wave-test.local", initialPassword),
      ).toBeNull();
    });

    it("rejects password change when current password is wrong", async () => {
      await expect(
        changeAdminPassword(createdAdminId, {
          currentPassword: "WrongCurrentPassword",
          newPassword: updatedPassword,
          confirmNewPassword: updatedPassword,
        }),
      ).rejects.toMatchObject({
        code: "INVALID_CURRENT_PASSWORD",
        status: 400,
      } satisfies Partial<AppError>);

      const stillValid = await verifyActiveAdminSession(createdAdminId, 1);
      expect(stillValid).not.toBeNull();
    });

    it("changes password, increments session_version, invalidates old sessions, and accepts only the new password", async () => {
      const result = await changeAdminPassword(createdAdminId, {
        currentPassword: initialPassword,
        newPassword: updatedPassword,
        confirmNewPassword: updatedPassword,
      });

      expect(result.sessionVersion).toBe(2);

      // Old session_version = 1 is now invalid
      expect(await verifyActiveAdminSession(createdAdminId, 1)).toBeNull();

      // New session_version = 2 is valid
      const active = await verifyActiveAdminSession(createdAdminId, 2);
      expect(active?.email).toBe(testEmail);

      // Old password no longer works
      expect(await authenticateAdmin(testEmail, initialPassword)).toBeNull();

      // New password works and returns sessionVersion = 2
      const authWithNew = await authenticateAdmin(testEmail, updatedPassword);
      expect(authWithNew?.sessionVersion).toBe(2);
    });
  },
);

