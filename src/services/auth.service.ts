import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { AppError, formatZodFieldErrors } from "@/lib/errors";
import {
  hashPassword,
  verifyPassword,
  verifyPasswordTimingSafe,
  verifySignupCode,
} from "@/lib/password";
import {
  adminChangePasswordSchema,
  adminRegisterSchema,
  normalizeEmail,
} from "@/lib/validations/auth.schema";

export interface SafeAdmin {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  sessionVersion: number;
}

export async function registerAdmin(rawInput: unknown): Promise<SafeAdmin> {
  const parsed = adminRegisterSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Thông tin đăng ký không hợp lệ.",
      400,
      formatZodFieldErrors(parsed.error),
    );
  }

  const { ADMIN_SIGNUP_CODE } = getServerEnv();
  if (!verifySignupCode(parsed.data.signupCode, ADMIN_SIGNUP_CODE)) {
    throw new AppError(
      "INVALID_SIGNUP_CODE",
      "Mã đăng ký nội bộ không chính xác.",
      403,
      { signupCode: ["Mã đăng ký nội bộ không chính xác."] },
    );
  }

  const normalizedEmail = normalizeEmail(parsed.data.email);
  const existing = await db.admin.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      "DUPLICATE_EMAIL",
      "Email này đã được sử dụng cho một tài khoản quản trị khác.",
      409,
      { email: ["Email này đã được đăng ký."] },
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);

  try {
    const admin = await db.admin.create({
      data: {
        name: parsed.data.name,
        email: normalizedEmail,
        passwordHash,
        sessionVersion: 1,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    return admin;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "DUPLICATE_EMAIL",
        "Email này đã được sử dụng cho một tài khoản quản trị khác.",
        409,
        { email: ["Email này đã được đăng ký."] },
      );
    }
    throw error;
  }
}

export async function authenticateAdmin(
  email: string,
  password: string,
): Promise<AuthenticatedAdmin | null> {
  const normalizedEmail = normalizeEmail(email);

  const admin = await db.admin.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      sessionVersion: true,
    },
  });

  const isValid = await verifyPasswordTimingSafe(password, admin?.passwordHash);
  if (!admin || !isValid) {
    return null;
  }

  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    sessionVersion: admin.sessionVersion,
  };
}

export async function verifyActiveAdminSession(
  adminId: string,
  sessionVersion: number,
): Promise<AuthenticatedAdmin | null> {
  if (!adminId || !Number.isInteger(sessionVersion) || sessionVersion < 1) {
    return null;
  }

  const admin = await db.admin.findUnique({
    where: { id: adminId },
    select: {
      id: true,
      name: true,
      email: true,
      sessionVersion: true,
    },
  });

  if (!admin || admin.sessionVersion !== sessionVersion) {
    return null;
  }

  return admin;
}

export async function changeAdminPassword(
  adminId: string,
  rawInput: unknown,
): Promise<{ sessionVersion: number }> {
  const parsed = adminChangePasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Thông tin đổi mật khẩu không hợp lệ.",
      400,
      formatZodFieldErrors(parsed.error),
    );
  }

  const admin = await db.admin.findUnique({
    where: { id: adminId },
    select: {
      id: true,
      passwordHash: true,
    },
  });

  if (!admin) {
    throw new AppError(
      "UNAUTHORIZED",
      "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
      401,
    );
  }

  const currentValid = await verifyPassword(
    parsed.data.currentPassword,
    admin.passwordHash,
  );
  if (!currentValid) {
    throw new AppError(
      "INVALID_CURRENT_PASSWORD",
      "Mật khẩu hiện tại không chính xác.",
      400,
      { currentPassword: ["Mật khẩu hiện tại không chính xác."] },
    );
  }

  const newPasswordHash = await hashPassword(parsed.data.newPassword);

  const updated = await db.admin.update({
    where: { id: admin.id },
    data: {
      passwordHash: newPasswordHash,
      sessionVersion: { increment: 1 },
    },
    select: {
      sessionVersion: true,
    },
  });

  return { sessionVersion: updated.sessionVersion };
}

