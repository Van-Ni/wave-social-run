import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { jsonError } from "@/lib/errors";
import { parseAdminRegistrationsSearchParams } from "@/lib/validations/registration.schema";
import { exportAdminEventRegistrationsExcel } from "@/services/registration.service";

interface RegistrationExportRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: RegistrationExportRouteContext,
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    const rawQuery = parseAdminRegistrationsSearchParams(
      request.nextUrl.searchParams,
    );

    const { buffer, filename } = await exportAdminEventRegistrationsExcel(
      id,
      rawQuery,
    );

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}

