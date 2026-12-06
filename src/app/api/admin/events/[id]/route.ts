import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { AppError, jsonError, jsonSuccess } from "@/lib/errors";
import { getAdminEventById, updateEvent } from "@/services/event.service";

interface EventRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: EventRouteContext) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    const event = await getAdminEventById(id);
    return jsonSuccess({ event });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: NextRequest, context: EventRouteContext) {
  try {
    await requireAdminApi();
    const { id } = await context.params;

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

    const event = await updateEvent(id, body);
    return jsonSuccess({ event });
  } catch (error) {
    return jsonError(error);
  }
}

