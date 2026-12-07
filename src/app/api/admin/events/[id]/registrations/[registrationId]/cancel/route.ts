import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { jsonError, jsonSuccess } from "@/lib/errors";
import { cancelAdminRegistration } from "@/services/registration.service";

interface RegistrationCancelRouteContext {
  params: Promise<{ id: string; registrationId: string }>;
}

export async function PATCH(
  _request: NextRequest,
  context: RegistrationCancelRouteContext,
) {
  try {
    await requireAdminApi();
    const { id, registrationId } = await context.params;
    const result = await cancelAdminRegistration(id, registrationId);
    return jsonSuccess(result);
  } catch (error) {
    return jsonError(error);
  }
}

