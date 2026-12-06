import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { AppError, jsonError, jsonSuccess } from "@/lib/errors";
import { getEventForm, updateEventForm } from "@/services/form.service";

interface EventFormRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: NextRequest,
  context: EventFormRouteContext,
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    const result = await getEventForm(id);
    return jsonSuccess(result);
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: EventFormRouteContext,
) {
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

    const result = await updateEventForm(id, body);
    return jsonSuccess(result);
  } catch (error) {
    return jsonError(error);
  }
}

