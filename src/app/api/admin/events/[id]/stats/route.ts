import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { jsonError, jsonSuccess } from "@/lib/errors";
import { getAdminEventStats } from "@/services/registration.service";

interface EventStatsRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: NextRequest,
  context: EventStatsRouteContext,
) {
  try {
    await requireAdminApi();
    const { id } = await context.params;
    const stats = await getAdminEventStats(id);
    return jsonSuccess(stats);
  } catch (error) {
    return jsonError(error);
  }
}

