import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { AppError, jsonError, jsonSuccess } from "@/lib/errors";
import { createEvent, listAdminEvents } from "@/services/event.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdminApi();

    const searchParams = request.nextUrl.searchParams;
    const result = await listAdminEvents({
      search: searchParams.get("search") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      registrationStatus: searchParams.get("registrationStatus") ?? undefined,
      sortBy: searchParams.get("sortBy") ?? undefined,
      sortOrder: searchParams.get("sortOrder") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });

    return NextResponse.json(
      {
        data: result.items,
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

export async function POST(request: NextRequest) {
  try {
    await requireAdminApi();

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

    const event = await createEvent(body);
    return jsonSuccess({ event }, 201);
  } catch (error) {
    return jsonError(error);
  }
}

