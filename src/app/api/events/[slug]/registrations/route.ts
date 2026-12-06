import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonSuccess } from "@/lib/errors";
import {
  extractClientIp,
  PUBLIC_REGISTRATION_RATE_LIMIT,
  recordRateLimitHit,
} from "@/lib/rate-limit";
import { submitPublicRegistration } from "@/services/registration.service";

export const dynamic = "force-dynamic";

interface PublicRegistrationRouteContext {
  params: Promise<{ slug: string }>;
}

export async function POST(
  request: NextRequest,
  context: PublicRegistrationRouteContext,
) {
  try {
    const { slug } = await context.params;
    const clientIp = extractClientIp(request.headers);
    const rateKey = `public-reg:${clientIp}:${slug.trim().toLowerCase()}`;
    const rateCheck = recordRateLimitHit(
      rateKey,
      PUBLIC_REGISTRATION_RATE_LIMIT,
    );

    if (!rateCheck.allowed) {
      return jsonError(
        new AppError(
          "RATE_LIMITED",
          "Bạn đã gửi quá nhiều yêu cầu đăng ký trong thời gian ngắn. Vui lòng thử lại sau vài phút.",
          429,
        ),
        { "Retry-After": String(rateCheck.retryAfterSeconds) },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError(
        "INVALID_JSON",
        "Định dạng dữ liệu gửi lên không hợp lệ.",
        400,
      );
    }

    const registration = await submitPublicRegistration(slug, body);
    return jsonSuccess({ registration }, 201);
  } catch (error) {
    return jsonError(error);
  }
}

