import type { NextRequest } from "next/server";
import { AppError, jsonError, jsonSuccess } from "@/lib/errors";
import { getPublicPublishedEventBySlug } from "@/services/registration.service";

export const dynamic = "force-dynamic";

interface PublicEventRouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(
  _request: NextRequest,
  context: PublicEventRouteContext,
) {
  try {
    const { slug } = await context.params;
    const event = await getPublicPublishedEventBySlug(slug);
    if (!event) {
      throw new AppError(
        "EVENT_NOT_FOUND",
        "Không tìm thấy sự kiện hoặc sự kiện chưa được công khai.",
        404,
      );
    }
    return jsonSuccess({ event });
  } catch (error) {
    return jsonError(error);
  }
}

