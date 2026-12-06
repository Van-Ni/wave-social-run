import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { jsonError, jsonSuccess } from "@/lib/errors";
import { closeRegistration } from "@/services/event.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    const event = await closeRegistration(id);
    return jsonSuccess({ event });
  } catch (error) {
    return jsonError(error);
  }
}

