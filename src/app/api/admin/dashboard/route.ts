import { requireAdminApi } from "@/lib/auth";
import { jsonError, jsonSuccess } from "@/lib/errors";
import { getAdminDashboardData } from "@/services/registration.service";

export async function GET() {
  try {
    await requireAdminApi();
    const dashboard = await getAdminDashboardData();
    return jsonSuccess(dashboard);
  } catch (error) {
    return jsonError(error);
  }
}

