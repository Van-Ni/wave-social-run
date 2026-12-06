import { cache } from "react";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/errors";
import {
  checkRateLimit,
  extractClientIp,
  LOGIN_RATE_LIMIT,
  recordRateLimitHit,
  resetRateLimitKey,
} from "@/lib/rate-limit";
import {
  adminLoginSchema,
  normalizeEmail,
} from "@/lib/validations/auth.schema";
import {
  authenticateAdmin,
  verifyActiveAdminSession,
  type AuthenticatedAdmin,
} from "@/services/auth.service";

const LOGIN_IP_RATE_LIMIT = {
  limit: 15,
  windowMs: 15 * 60 * 1000,
};

class RateLimitedCredentialsError extends CredentialsSignin {
  code = "RATE_LIMITED";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 12, // 12 hours
  },
  pages: {
    signIn: "/admin/login",
  },
  providers: [
    Credentials({
      name: "Admin Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = adminLoginSchema.safeParse({
          email: credentials?.email,
          password: credentials?.password,
        });

        if (!parsed.success) {
          return null;
        }

        const normalizedEmail = normalizeEmail(parsed.data.email);
        const clientIp = extractClientIp(request.headers);
        const ipEmailKey = `login:ip-email:${clientIp}:${normalizedEmail}`;
        const ipKey = `login:ip:${clientIp}`;

        const emailCheck = checkRateLimit(ipEmailKey, LOGIN_RATE_LIMIT);
        const ipCheck = checkRateLimit(ipKey, LOGIN_IP_RATE_LIMIT);
        if (!emailCheck.allowed || !ipCheck.allowed) {
          throw new RateLimitedCredentialsError();
        }

        const admin = await authenticateAdmin(
          normalizedEmail,
          parsed.data.password,
        );

        if (!admin) {
          recordRateLimitHit(ipEmailKey, LOGIN_RATE_LIMIT);
          recordRateLimitHit(ipKey, LOGIN_IP_RATE_LIMIT);
          return null;
        }

        resetRateLimitKey(ipEmailKey);
        return {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          sessionVersion: admin.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.adminId = user.id;
        token.sessionVersion = user.sessionVersion;
        token.name = user.name;
        token.email = user.email;
      }
      return token;
    },
    session({ session, token }) {
      if (
        session.user &&
        typeof token.adminId === "string" &&
        typeof token.sessionVersion === "number"
      ) {
        session.user.id = token.adminId;
        session.user.sessionVersion = token.sessionVersion;
      }
      return session;
    },
  },
});

/**
 * Verifies both the signed Auth.js JWT and the current database `session_version`.
 * Returns null if unauthenticated, expired, deleted, or invalidated by password change.
 */
export const getCurrentAdmin = cache(
  async (): Promise<AuthenticatedAdmin | null> => {
    const session = await auth();
    const adminId = session?.user?.id;
    const sessionVersion = session?.user?.sessionVersion;

    if (!adminId || typeof sessionVersion !== "number") {
      return null;
    }

    return verifyActiveAdminSession(adminId, sessionVersion);
  },
);

/**
 * Server Component guard for protected Admin pages.
 * Redirects unauthenticated or invalidated sessions to /admin/login.
 */
export async function requireAdminPage(): Promise<AuthenticatedAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  return admin;
}

/**
 * Reusable Server guard for Admin Route Handlers (/api/admin/*).
 * Throws 401 AppError if session is missing or invalidated.
 */
export async function requireAdminApi(): Promise<AuthenticatedAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    throw new AppError(
      "UNAUTHORIZED",
      "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.",
      401,
    );
  }
  return admin;
}

/**
 * Redirects already-authenticated admins away from /admin/login and /admin/register.
 * Uses DB-checked `getCurrentAdmin()` so stale/invalidated cookies never cause a redirect loop.
 */
export async function redirectIfAuthenticated(): Promise<void> {
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect("/admin");
  }
}
