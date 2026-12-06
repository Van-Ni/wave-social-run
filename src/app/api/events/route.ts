import { jsonError, jsonSuccess } from "@/lib/errors";
import { listPublicPublishedEvents } from "@/services/registration.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await listPublicPublishedEvents();
    return jsonSuccess(result);
  } catch (error) {
    return jsonError(error);
  }
}

