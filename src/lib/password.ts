import { createHash, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;

/**
 * Dummy bcrypt hash used to run constant-time verification when an email does not exist,
 * preventing timing-based user enumeration during login.
 */
const DUMMY_BCRYPT_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKxGhu67.nM6yI2i6l.1Z3s0T3d2gR/t6e3tW";

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_COST);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export async function verifyPasswordTimingSafe(
  plainPassword: string,
  passwordHash: string | null | undefined,
): Promise<boolean> {
  if (!passwordHash) {
    await bcrypt.compare(plainPassword, DUMMY_BCRYPT_HASH);
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}

/**
 * Constant-time comparison via SHA-256 digests so both timing and length are protected.
 */
export function verifySignupCode(
  submittedCode: string,
  expectedCode: string,
): boolean {
  const left = createHash("sha256").update(submittedCode.trim(), "utf8").digest();
  const right = createHash("sha256").update(expectedCode.trim(), "utf8").digest();
  return timingSafeEqual(left, right);
}

