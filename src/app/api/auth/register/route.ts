import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonSuccess } from "@/lib/errors";
import {
  checkRateLimit,
  extractClientIp,
  recordRateLimitHit,
  REGISTER_RATE_LIMIT,
} from "@/lib/rate-limit";
import { registerAdmin } from "@/services/auth.service";

export async function POST(request: NextRequest) {
  try {
    const clientIp = extractClientIp(request.headers);
    const rateKey = `register:ip:${clientIp}`;
    const limitStatus = checkRateLimit(rateKey, REGISTER_RATE_LIMIT);

    if (!limitStatus.allowed) {
      throw new AppError(
        "RATE_LIMITED",
        "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.",
        429,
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

    // Count every signup attempt to prevent brute-forcing ADMIN_SIGNUP_CODE.
    recordRateLimitHit(rateKey, REGISTER_RATE_LIMIT);

    const admin = await registerAdmin(body);
    return jsonSuccess({ admin }, 201);
  } catch (error) {
    return jsonError(error);
  }
}

