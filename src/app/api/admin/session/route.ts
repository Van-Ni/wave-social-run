import { requireAdminApi } from "@/lib/auth";
import { jsonError, jsonSuccess } from "@/lib/errors";

export async function GET() {
  try {
    const admin = await requireAdminApi();
    return jsonSuccess({
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}

