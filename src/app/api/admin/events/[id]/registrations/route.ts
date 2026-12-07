import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { jsonError } from "@/lib/errors";
import { parseAdminRegistrationsSearchParams } from "@/lib/validations/registration.schema";
import { listAdminEventRegistrations } from "@/services/registration.service";

interface EventRegistrationsRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: EventRegistrationsRouteContext,
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    const rawQuery = parseAdminRegistrationsSearchParams(
      request.nextUrl.searchParams,
    );
    const result = await listAdminEventRegistrations(id, rawQuery);

    return NextResponse.json(
      {
        data: {
          event: result.event,
          customFields: result.customFields,
          items: result.items,
        },
        meta: result.meta,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    return jsonError(error);
  }
}

