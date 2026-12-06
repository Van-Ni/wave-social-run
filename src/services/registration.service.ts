import { Prisma, type Event } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { AppError, formatZodFieldErrors } from "@/lib/errors";
import {
  computeRegistrationAvailability,
  computeRemainingSlots,
  type RegistrationAvailability,
} from "@/lib/events";
import {
  createDefaultFormSchema,
  normalizeStoredFormSchema,
  type FormSchema,
} from "@/lib/form-schema";
import {
  formSchemaValidator,
  validateFormAnswers,
} from "@/lib/validations/form.schema";

export interface PublicEventDto {
  id: string;
  slug: string;
  title: string;
  description: string;
  location: string;
  eventDate: string;
  registrationOpenAt: string;
  registrationCloseAt: string;
  bannerUrl: string | null;
  status: "PUBLISHED";
  capacity: number;
  registeredCount: number;
  remainingSlots: number;
  registrationAvailability: RegistrationAvailability;
  isPast: boolean;
  formSchema: FormSchema;
}

export interface PublicEventsListDto {
  upcoming: PublicEventDto[];
  past: PublicEventDto[];
  featuredEvent: PublicEventDto | null;
}

export interface RegistrationReceiptDto {
  id: string;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  eventDate: string;
  location: string;
  fullName: string;
  email: string;
  createdAt: string;
}

const publicRegistrationPayloadSchema = z
  .object({
    values: z.record(z.string(), z.unknown()),
    /** Hidden anti-spam honeypot field — real users leave it empty */
    website: z.string().max(200).optional(),
  })
  .strict();

function toPublicEventDto(
  event: Event,
  confirmedCount: number,
  now: Date = new Date(),
): PublicEventDto | null {
  if (
    event.status !== "PUBLISHED" ||
    !event.eventDate ||
    !event.registrationOpenAt ||
    !event.registrationCloseAt
  ) {
    return null;
  }

  const normalizedForm =
    normalizeStoredFormSchema(event.formSchema) ?? createDefaultFormSchema();
  const parsedForm = formSchemaValidator.safeParse(normalizedForm);
  const safeForm = parsedForm.success
    ? parsedForm.data
    : createDefaultFormSchema();

  const remainingSlots = computeRemainingSlots(event.capacity, confirmedCount);
  const registrationAvailability = computeRegistrationAvailability(
    {
      status: event.status,
      registrationEnabled: event.registrationEnabled,
      eventDate: event.eventDate,
      registrationOpenAt: event.registrationOpenAt,
      registrationCloseAt: event.registrationCloseAt,
      capacity: event.capacity,
      confirmedCount,
    },
    now,
  );

  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    description: event.description,
    location: event.location,
    eventDate: event.eventDate.toISOString(),
    registrationOpenAt: event.registrationOpenAt.toISOString(),
    registrationCloseAt: event.registrationCloseAt.toISOString(),
    bannerUrl: event.bannerUrl,
    status: "PUBLISHED",
    capacity: event.capacity,
    registeredCount: confirmedCount,
    remainingSlots,
    registrationAvailability,
    isPast: event.eventDate.getTime() < now.getTime(),
    formSchema: safeForm,
  };
}

/**
 * Lists all PUBLISHED events for public pages & `/api/events`.
 * Never returns DRAFT/ARCHIVED events or any runner PII.
 */
export async function listPublicPublishedEvents(
  now: Date = new Date(),
): Promise<PublicEventsListDto> {
  const rows = await db.event.findMany({
    where: {
      status: "PUBLISHED",
      eventDate: { not: null },
      registrationOpenAt: { not: null },
      registrationCloseAt: { not: null },
    },
    include: {
      _count: {
        select: {
          registrations: {
            where: { status: "CONFIRMED" },
          },
        },
      },
    },
    orderBy: [{ eventDate: "asc" }, { createdAt: "desc" }],
  });

  const mapped = rows
    .map((row) => toPublicEventDto(row, row._count.registrations, now))
    .filter((item): item is PublicEventDto => item !== null);

  const upcoming = mapped
    .filter((item) => !item.isPast)
    .sort(
      (a, b) =>
        new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime(),
    );

  const past = mapped
    .filter((item) => item.isPast)
    .sort(
      (a, b) =>
        new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime(),
    );

  const featuredEvent =
    upcoming.find((item) => item.registrationAvailability === "OPEN") ??
    upcoming.find((item) => item.registrationAvailability === "NOT_OPEN") ??
    upcoming[0] ??
    past[0] ??
    null;

  return {
    upcoming,
    past,
    featuredEvent,
  };
}

/**
 * Loads a single PUBLISHED event by slug for `/events/[slug]` and `/api/events/[slug]`.
 * Returns `null` for non-existent, DRAFT, or ARCHIVED events so callers respond 404.
 */
export async function getPublicPublishedEventBySlug(
  slug: string,
  now: Date = new Date(),
): Promise<PublicEventDto | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  const row = await db.event.findUnique({
    where: { slug: cleanSlug },
    include: {
      _count: {
        select: {
          registrations: {
            where: { status: "CONFIRMED" },
          },
        },
      },
    },
  });

  if (!row) return null;
  return toPublicEventDto(row, row._count.registrations, now);
}

/**
 * Creates a public runner registration inside a PostgreSQL transaction locked
 * on the target `events` row (`SELECT id FROM events WHERE slug = $1 FOR UPDATE`).
 *
 * Guarantees:
 * - Synchronized with Admin capacity edits, open/close toggles, form edits, and cancellations.
 * - Never exceeds event capacity under concurrent submissions.
 * - Normalizes email (`trim().toLowerCase()`) and enforces unique `(event_id, normalized_email)`.
 * - Stores `full_name` and `email` in dedicated columns (never duplicated in `answers` JSONB).
 * - Preserves `phone` leading zero as string and rejects unknown answer keys.
 */
export async function submitPublicRegistration(
  slug: string,
  rawInput: unknown,
  now: Date = new Date(),
): Promise<RegistrationReceiptDto> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const payloadCheck = publicRegistrationPayloadSchema.safeParse(rawInput);
  if (!payloadCheck.success) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Dữ liệu đăng ký gửi lên không hợp lệ.",
      400,
      formatZodFieldErrors(payloadCheck.error),
    );
  }

  // Honeypot anti-spam trap: real humans never fill hidden `website` input
  if (payloadCheck.data.website && payloadCheck.data.website.trim().length > 0) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Yêu cầu đăng ký không hợp lệ.",
      400,
    );
  }

  return db.$transaction(
    async (tx) => {
    // Event-level PostgreSQL row lock synchronized with withEventLock()
    const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM events WHERE slug = ${cleanSlug} FOR UPDATE
    `;

    if (lockedRows.length === 0) {
      throw new AppError(
        "EVENT_NOT_FOUND",
        "Không tìm thấy sự kiện hoặc sự kiện chưa được công khai.",
        404,
      );
    }

    const eventId = lockedRows[0]!.id;
    const event = await tx.event.findUnique({
      where: { id: eventId },
    });

    if (!event || event.status !== "PUBLISHED") {
      throw new AppError(
        "EVENT_NOT_FOUND",
        "Không tìm thấy sự kiện hoặc sự kiện chưa được công khai.",
        404,
      );
    }

    if (
      !event.eventDate ||
      !event.registrationOpenAt ||
      !event.registrationCloseAt
    ) {
      throw new AppError(
        "REGISTRATION_CLOSED",
        "Sự kiện chưa hoàn tất lịch mở đăng ký.",
        409,
      );
    }

    const confirmedCount = await tx.registration.count({
      where: {
        eventId: event.id,
        status: "CONFIRMED",
      },
    });

    // Check registration window, manual toggle, and remaining capacity inside the lock
    if (!event.registrationEnabled) {
      throw new AppError(
        "REGISTRATION_CLOSED",
        "Cổng đăng ký cho sự kiện này hiện đang đóng.",
        409,
      );
    }

    if (now.getTime() < event.registrationOpenAt.getTime()) {
      throw new AppError(
        "REGISTRATION_NOT_OPEN",
        "Cổng đăng ký chưa mở. Vui lòng quay lại khi đến thời gian mở đăng ký.",
        409,
      );
    }

    if (now.getTime() > event.registrationCloseAt.getTime()) {
      throw new AppError(
        "REGISTRATION_CLOSED",
        "Thời gian đăng ký cho sự kiện này đã kết thúc.",
        409,
      );
    }

    if (confirmedCount >= event.capacity) {
      throw new AppError(
        "SOLD_OUT",
        "Rất tiếc, sự kiện đã đạt đủ số lượng runner tối đa.",
        409,
      );
    }

    // Validate answers strictly against the locked event.form_schema
    const normalizedSchema = normalizeStoredFormSchema(event.formSchema);
    const parsedSchema = normalizedSchema
      ? formSchemaValidator.safeParse(normalizedSchema)
      : null;

    if (!parsedSchema || !parsedSchema.success) {
      throw new AppError(
        "INVALID_FORM_SCHEMA",
        "Biểu mẫu đăng ký của sự kiện đang tạm bảo trì. Vui lòng thử lại sau.",
        409,
      );
    }

    const answerValidation = validateFormAnswers(
      parsedSchema.data,
      payloadCheck.data.values,
    );

    if (!answerValidation.success) {
      const details: Record<string, string[]> = {};
      for (const [fieldId, message] of Object.entries(
        answerValidation.fieldErrors,
      )) {
        details[fieldId] = [message];
      }
      throw new AppError(
        "VALIDATION_ERROR",
        answerValidation.message,
        422,
        details,
      );
    }

    const { fullName, email, normalizedEmail, answers } = answerValidation.data;

    // Enforce one registration per normalized email per event (cancelled emails cannot re-register in MVP)
    const duplicate = await tx.registration.findUnique({
      where: {
        eventId_normalizedEmail: {
          eventId: event.id,
          normalizedEmail,
        },
      },
      select: { id: true, status: true },
    });

    if (duplicate) {
      throw new AppError(
        "DUPLICATE_REGISTRATION",
        duplicate.status === "CANCELLED"
          ? "Email này trước đó đã đăng ký và đã bị hủy trong sự kiện này. Vui lòng liên hệ WAVE nếu cần hỗ trợ."
          : "Email này đã đăng ký tham gia sự kiện này rồi.",
        409,
        {
          email: ["Email này đã được sử dụng để đăng ký sự kiện này."],
        },
      );
    }

    try {
      const created = await tx.registration.create({
        data: {
          eventId: event.id,
          fullName,
          email,
          normalizedEmail,
          answers: answers as Prisma.InputJsonValue,
          status: "CONFIRMED",
        },
      });

      return {
        id: created.id,
        eventId: event.id,
        eventSlug: event.slug,
        eventTitle: event.title,
        eventDate: event.eventDate.toISOString(),
        location: event.location,
        fullName: created.fullName,
        email: created.email,
        createdAt: created.createdAt.toISOString(),
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(
          "DUPLICATE_REGISTRATION",
          "Email này đã đăng ký tham gia sự kiện này rồi.",
          409,
          {
            email: ["Email này đã được sử dụng để đăng ký sự kiện này."],
          },
        );
      }
      throw error;
    }
  },
    { maxWait: 10_000, timeout: 15_000 },
  );
}
