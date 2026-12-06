import type { Event, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export interface LockedEventContext {
  tx: Prisma.TransactionClient;
  event: Event;
  confirmedCount: number;
}

/**
 * Reusable PostgreSQL event-level row-locking transaction helper.
 * Acquires `SELECT id FROM events WHERE id = $1 FOR UPDATE` before reading state
 * so concurrent edits, capacity updates, form updates, registrations, and
 * cancellations are strictly serialized per event.
 */
export async function withEventLock<T>(
  eventId: string,
  operation: (ctx: LockedEventContext) => Promise<T>,
): Promise<T> {
  if (!isValidUuid(eventId)) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  return db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM events WHERE id = ${eventId}::uuid FOR UPDATE
    `;

    if (locked.length === 0) {
      throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
    }

    const event = await tx.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
    }

    const confirmedCount = await tx.registration.count({
      where: {
        eventId,
        status: "CONFIRMED",
      },
    });

    return operation({ tx, event, confirmedCount });
  });
}

