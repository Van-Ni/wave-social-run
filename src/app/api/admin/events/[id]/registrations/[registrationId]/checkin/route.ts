import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { AppError, formatZodFieldErrors, jsonError, jsonSuccess } from "@/lib/errors";
import { toggleAdminCheckInSchema } from "@/lib/validations/registration.schema";
import { setAdminRegistrationCheckIn } from "@/services/registration.service";

interface RegistrationCheckInRouteContext {
  params: Promise<{ id: string; registrationId: string }>;
}

export async function PATCH(
  request: NextRequest,
  context: RegistrationCheckInRouteContext,
) {
  try {
    await requireAdminApi();
    const { id, registrationId } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError(
        "INVALID_JSON",
        "Dữ liệu gửi lên không đúng định dạng JSON.",
        400,
      );
    }

    const parsed = toggleAdminCheckInSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Trạng thái check-in không hợp lệ.",
        400,
        formatZodFieldErrors(parsed.error),
      );
    }

    const result = await setAdminRegistrationCheckIn(
      id,
      registrationId,
      parsed.data.checkedIn,
    );

    return jsonSuccess(result);
  } catch (error) {
    return jsonError(error);
  }
}

