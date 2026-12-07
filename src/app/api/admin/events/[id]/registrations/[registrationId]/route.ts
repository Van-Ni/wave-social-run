import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { jsonError, jsonSuccess } from "@/lib/errors";
import { getAdminRegistrationById } from "@/services/registration.service";

interface RegistrationDetailRouteContext {
  params: Promise<{ id: string; registrationId: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RegistrationDetailRouteContext,
) {
  try {
    await requireAdminApi();
    const { id, registrationId } = await context.params;
    const registration = await getAdminRegistrationById(id, registrationId);
    return jsonSuccess({ registration });
  } catch (error) {
    return jsonError(error);
  }
}

