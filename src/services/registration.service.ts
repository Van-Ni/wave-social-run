import {
  Prisma,
  type Event,
  type EventStatus,
  type RegistrationStatus,
} from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { formatVietnamIsoDate } from "@/lib/date";
import { AppError, formatZodFieldErrors } from "@/lib/errors";
import { isValidUuid, withEventLock } from "@/lib/event-lock";
import {
  computeRegistrationAvailability,
  computeRemainingSlots,
  type RegistrationAvailability,
} from "@/lib/events";
import {
  buildRegistrationsExcelBuffer,
  buildRegistrationsExportFilename,
  formatDynamicAnswerDisplay,
} from "@/lib/excel";
import {
  createDefaultFormSchema,
  isChoiceFormField,
  normalizeStoredFormSchema,
  sortAndReindexFields,
  type ChoiceFormField,
  type FormField,
  type FormFieldType,
  type FormSchema,
} from "@/lib/form-schema";
import {
  formSchemaValidator,
  validateFormAnswers,
} from "@/lib/validations/form.schema";
import { listAdminRegistrationsQuerySchema } from "@/lib/validations/registration.schema";
import {
  getAdminDashboardSummary,
  type AdminDashboardSummary,
} from "@/services/event.service";

export interface PublicEventDto {
  id: string;
  slug: string;
  title: string;
  description: string;
  location: string;
  locationMapUrl: string | null;
  eventDate: string;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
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
  locationMapUrl: string | null;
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
  if (event.status !== "PUBLISHED" || !event.eventDate) {
    return null;
  }

  const normalizedForm =
    normalizeStoredFormSchema(event.formSchema) ?? createDefaultFormSchema();
  const parsedForm = formSchemaValidator.safeParse(normalizedForm);
  const safeForm = parsedForm.success
    ? parsedForm.data
    : createDefaultFormSchema();

  const remainingSlots = computeRemainingSlots(event.capacity, confirmedCount);
  const registrationAvailability = computeRegistrationAvailability({
    status: event.status,
    registrationEnabled: event.registrationEnabled,
    eventDate: event.eventDate,
    capacity: event.capacity,
    confirmedCount,
  });

  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    description: event.description,
    location: event.location,
    locationMapUrl: event.locationMapUrl,
    eventDate: event.eventDate.toISOString(),
    registrationOpenAt: event.registrationOpenAt
      ? event.registrationOpenAt.toISOString()
      : null,
    registrationCloseAt: event.registrationCloseAt
      ? event.registrationCloseAt.toISOString()
      : null,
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

    if (!event.eventDate) {
      throw new AppError(
        "REGISTRATION_CLOSED",
        "Sự kiện chưa thiết lập ngày giờ diễn ra.",
        409,
      );
    }

    const confirmedCount = await tx.registration.count({
      where: {
        eventId: event.id,
        status: "CONFIRMED",
      },
    });

    // Check manual registration toggle and remaining capacity inside the lock
    if (!event.registrationEnabled) {
      throw new AppError(
        "REGISTRATION_CLOSED",
        "Cổng đăng ký cho sự kiện này hiện đang đóng.",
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
        locationMapUrl: event.locationMapUrl,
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

// ============================================================================
// Phase 7 — Admin Runner Management, Statistics & Export Excel Services
// ============================================================================

export interface DailyRegistrationStat {
  /** YYYY-MM-DD in Asia/Ho_Chi_Minh */
  date: string;
  /** DD/MM display label */
  label: string;
  confirmed: number;
  cancelled: number;
  total: number;
}

export interface CategoricalOptionStat {
  optionId: string;
  label: string;
  count: number;
  percentage: number;
}

export interface CategoricalFieldStat {
  fieldId: string;
  label: string;
  type: "radio" | "select" | "checkbox";
  answeredCount: number;
  options: CategoricalOptionStat[];
}

export interface AdminEventStatsDto {
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  status: EventStatus;
  capacity: number;
  confirmedCount: number;
  cancelledCount: number;
  checkedInCount: number;
  checkInPercentage: number;
  totalRegistrations: number;
  remainingSlots: number;
  fillPercentage: number;
  registrationAvailability: RegistrationAvailability;
  registrationsByDate: DailyRegistrationStat[];
  categoricalStats: CategoricalFieldStat[];
}

export interface AdminRegistrationEventSummary {
  id: string;
  title: string;
  slug: string;
  status: EventStatus;
  capacity: number;
  confirmedCount: number;
  cancelledCount: number;
  checkedInCount: number;
  remainingSlots: number;
  registrationEnabled: boolean;
  registrationAvailability: RegistrationAvailability;
}

export interface AdminRegistrationRowDto {
  id: string;
  rowNumber: number;
  eventId: string;
  fullName: string;
  email: string;
  status: RegistrationStatus;
  checkedIn: boolean;
  checkedInAt: string | null;
  answers: Record<string, unknown>;
  formattedAnswers: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedAdminRegistrationsDto {
  event: AdminRegistrationEventSummary;
  customFields: FormField[];
  items: AdminRegistrationRowDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminRegistrationDetailFieldAnswer {
  fieldId: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  rawValue: unknown;
  displayValue: string;
}

export interface AdminRegistrationDetailDto {
  id: string;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  fullName: string;
  email: string;
  status: RegistrationStatus;
  checkedIn: boolean;
  checkedInAt: string | null;
  createdAt: string;
  updatedAt: string;
  fieldAnswers: AdminRegistrationDetailFieldAnswer[];
}

export interface CancelAdminRegistrationResult {
  registration: {
    id: string;
    eventId: string;
    fullName: string;
    email: string;
    status: RegistrationStatus;
    checkedIn: boolean;
    checkedInAt: string | null;
    createdAt: string;
    updatedAt: string;
  };
  event: AdminRegistrationEventSummary;
}

export interface SetAdminRegistrationCheckInResult {
  registration: {
    id: string;
    eventId: string;
    fullName: string;
    email: string;
    status: RegistrationStatus;
    checkedIn: boolean;
    checkedInAt: string | null;
    createdAt: string;
    updatedAt: string;
  };
  event: AdminRegistrationEventSummary;
}

function toAnswersRecord(value: Prisma.JsonValue): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function resolveEventFormSchema(rawSchema: Prisma.JsonValue): FormSchema {
  const normalized =
    normalizeStoredFormSchema(rawSchema) ?? createDefaultFormSchema();
  return {
    version: normalized.version,
    fields: sortAndReindexFields(normalized.fields),
  };
}

function buildSingleAnswerWhereClause(
  field: FormField,
  filterValue: string,
): Prisma.RegistrationWhereInput | null {
  if (field.type === "radio" || field.type === "select") {
    return {
      answers: {
        path: [field.id],
        equals: filterValue,
      },
    };
  }

  if (field.type === "checkbox") {
    return {
      answers: {
        path: [field.id],
        array_contains: [filterValue],
      },
    };
  }

  if (field.type === "number") {
    const numericVal = Number(filterValue);
    if (Number.isFinite(numericVal)) {
      return {
        answers: {
          path: [field.id],
          equals: numericVal,
        },
      };
    }
    return null;
  }

  if (field.type === "date") {
    return {
      answers: {
        path: [field.id],
        equals: filterValue,
      },
    };
  }

  return {
    answers: {
      path: [field.id],
      string_contains: filterValue,
      mode: "insensitive",
    },
  };
}

function buildDynamicAnswerWhereClauses(
  customFields: FormField[],
  answerFilters: Record<string, string | string[]>,
): Prisma.RegistrationWhereInput[] {
  const fieldMap = new Map(customFields.map((field) => [field.id, field]));
  const clauses: Prisma.RegistrationWhereInput[] = [];

  for (const [fieldId, rawValue] of Object.entries(answerFilters)) {
    const field = fieldMap.get(fieldId);
    if (!field) {
      continue;
    }

    const values = (Array.isArray(rawValue) ? rawValue : [rawValue])
      .map((val) => val.trim())
      .filter((val) => val.length > 0 && val !== "ALL");

    if (values.length === 0) {
      continue;
    }

    const fieldClauses = values
      .map((val) => buildSingleAnswerWhereClause(field, val))
      .filter((clause): clause is Prisma.RegistrationWhereInput => clause !== null);

    if (fieldClauses.length === 1) {
      clauses.push(fieldClauses[0]!);
    } else if (fieldClauses.length > 1) {
      clauses.push({ OR: fieldClauses });
    }
  }

  return clauses;
}

/**
 * Computes comprehensive registration statistics for an event:
 * - Slot capacity / progress / availability
 * - Daily registration counts grouped in `Asia/Ho_Chi_Minh`
 * - Categorical breakdowns for all choice questions (`radio`, `select`, `checkbox`)
 */
export async function getAdminEventStats(
  eventId: string,
): Promise<AdminEventStatsDto> {
  if (!isValidUuid(eventId)) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const event = await db.event.findUnique({
    where: { id: eventId },
  });

  if (!event) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const registrations = await db.registration.findMany({
    where: { eventId: event.id },
    select: {
      status: true,
      checkedInAt: true,
      answers: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  let confirmedCount = 0;
  let cancelledCount = 0;
  let checkedInCount = 0;
  const dateBuckets = new Map<
    string,
    { confirmed: number; cancelled: number }
  >();

  for (const reg of registrations) {
    if (reg.status === "CONFIRMED") {
      confirmedCount += 1;
      if (reg.checkedInAt !== null) {
        checkedInCount += 1;
      }
    } else {
      cancelledCount += 1;
    }

    const isoDate = formatVietnamIsoDate(reg.createdAt);
    const bucket = dateBuckets.get(isoDate) ?? { confirmed: 0, cancelled: 0 };
    if (reg.status === "CONFIRMED") {
      bucket.confirmed += 1;
    } else {
      bucket.cancelled += 1;
    }
    dateBuckets.set(isoDate, bucket);
  }

  const registrationsByDate: DailyRegistrationStat[] = Array.from(
    dateBuckets.entries(),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([isoDate, counts]) => {
      const [, month = "", day = ""] = isoDate.split("-");
      return {
        date: isoDate,
        label: `${day}/${month}`,
        confirmed: counts.confirmed,
        cancelled: counts.cancelled,
        total: counts.confirmed + counts.cancelled,
      };
    });

  const formSchema = resolveEventFormSchema(event.formSchema);
  const choiceFields = formSchema.fields.filter(
    (field): field is ChoiceFormField =>
      !field.isSystem && isChoiceFormField(field),
  );

  const confirmedAnswers = registrations
    .filter((reg) => reg.status === "CONFIRMED")
    .map((reg) => toAnswersRecord(reg.answers));

  const categoricalStats: CategoricalFieldStat[] = choiceFields.map((field) => {
    const optionCounts = new Map<string, number>();
    for (const option of field.options) {
      optionCounts.set(option.id, 0);
    }

    let answeredCount = 0;
    for (const answers of confirmedAnswers) {
      const val = answers[field.id];
      if (field.type === "checkbox") {
        if (Array.isArray(val)) {
          const validIds = val.filter(
            (item): item is string => typeof item === "string" && item.length > 0,
          );
          if (validIds.length > 0) {
            answeredCount += 1;
            for (const optId of validIds) {
              optionCounts.set(optId, (optionCounts.get(optId) ?? 0) + 1);
            }
          }
        }
      } else if (typeof val === "string" && val.length > 0) {
        answeredCount += 1;
        optionCounts.set(val, (optionCounts.get(val) ?? 0) + 1);
      }
    }

    const knownOptionIds = new Set(field.options.map((opt) => opt.id));
    const options: CategoricalOptionStat[] = field.options.map((option) => {
      const count = optionCounts.get(option.id) ?? 0;
      const percentage =
        answeredCount > 0 ? Math.round((count / answeredCount) * 100) : 0;
      return {
        optionId: option.id,
        label: option.label,
        count,
        percentage,
      };
    });

    // Preserve counts for any legacy option IDs if present
    for (const [optId, count] of optionCounts.entries()) {
      if (!knownOptionIds.has(optId) && count > 0) {
        options.push({
          optionId: optId,
          label: optId,
          count,
          percentage:
            answeredCount > 0 ? Math.round((count / answeredCount) * 100) : 0,
        });
      }
    }

    return {
      fieldId: field.id,
      label: field.label,
      type: field.type,
      answeredCount,
      options,
    };
  });

  const remainingSlots = computeRemainingSlots(event.capacity, confirmedCount);
  const fillPercentage =
    event.capacity > 0
      ? Math.min(100, Math.round((confirmedCount / event.capacity) * 100))
      : 0;
  const checkInPercentage =
    confirmedCount > 0
      ? Math.min(100, Math.round((checkedInCount / confirmedCount) * 100))
      : 0;
  const registrationAvailability = computeRegistrationAvailability({
    status: event.status,
    registrationEnabled: event.registrationEnabled,
    eventDate: event.eventDate,
    capacity: event.capacity,
    confirmedCount,
  });

  return {
    eventId: event.id,
    eventTitle: event.title,
    eventSlug: event.slug,
    status: event.status,
    capacity: event.capacity,
    confirmedCount,
    cancelledCount,
    checkedInCount,
    checkInPercentage,
    totalRegistrations: confirmedCount + cancelledCount,
    remainingSlots,
    fillPercentage,
    registrationAvailability,
    registrationsByDate,
    categoricalStats,
  };
}

/**
 * Lists registrations for an event with server-side search, status filter,
 * dynamic JSONB answer filters, sorting, and optional pagination.
 * Pass `{ paginate: false }` for Excel export across all matching rows.
 */
export async function listAdminEventRegistrations(
  eventId: string,
  rawQuery: Record<string, unknown>,
  options: { paginate?: boolean; now?: Date } = {},
): Promise<PaginatedAdminRegistrationsDto> {
  if (!isValidUuid(eventId)) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const parsed = listAdminRegistrationsQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Tham số tìm kiếm hoặc lọc runner không hợp lệ.",
      400,
      formatZodFieldErrors(parsed.error),
    );
  }

  const [event, confirmedCount, cancelledCount, checkedInCount] =
    await Promise.all([
      db.event.findUnique({
        where: { id: eventId },
      }),
      db.registration.count({
        where: { eventId, status: "CONFIRMED" },
      }),
      db.registration.count({
        where: { eventId, status: "CANCELLED" },
      }),
      db.registration.count({
        where: {
          eventId,
          status: "CONFIRMED",
          checkedInAt: { not: null },
        },
      }),
    ]);

  if (!event) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const formSchema = resolveEventFormSchema(event.formSchema);
  const customFields = formSchema.fields.filter((field) => !field.isSystem);

  const {
    search,
    status,
    checkIn,
    answerFilters,
    sortBy,
    sortOrder,
    page,
    pageSize,
  } = parsed.data;

  const dynamicWhereClauses = buildDynamicAnswerWhereClauses(
    customFields,
    answerFilters,
  );

  const where: Prisma.RegistrationWhereInput = {
    eventId: event.id,
    ...(status !== "ALL" ? { status } : {}),
    ...(checkIn === "CHECKED_IN"
      ? { checkedInAt: { not: null } }
      : checkIn === "NOT_CHECKED_IN"
        ? { checkedInAt: null }
        : {}),
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(dynamicWhereClauses.length > 0 ? { AND: dynamicWhereClauses } : {}),
  };

  const orderBy: Prisma.RegistrationOrderByWithRelationInput[] =
    sortBy === "fullName"
      ? [{ fullName: sortOrder }, { createdAt: "desc" }, { id: "asc" }]
      : sortBy === "email"
        ? [{ email: sortOrder }, { createdAt: "desc" }, { id: "asc" }]
        : sortBy === "status"
          ? [{ status: sortOrder }, { createdAt: "desc" }, { id: "asc" }]
          : sortBy === "checkedInAt"
            ? [
                { checkedInAt: { sort: sortOrder, nulls: "last" } },
                { createdAt: "desc" },
                { id: "asc" },
              ]
            : [{ createdAt: sortOrder }, { id: "asc" }];

  const shouldPaginate = options.paginate !== false;
  const requestedSkip = shouldPaginate ? (page - 1) * pageSize : 0;

  const [total, initialRows] = await Promise.all([
    db.registration.count({ where }),
    db.registration.findMany({
      where,
      orderBy,
      ...(shouldPaginate ? { skip: requestedSkip, take: pageSize } : {}),
    }),
  ]);

  const totalPages = shouldPaginate
    ? Math.max(1, Math.ceil(total / pageSize))
    : 1;
  const safePage = shouldPaginate ? Math.min(page, totalPages) : 1;
  const skip = shouldPaginate ? (safePage - 1) * pageSize : 0;

  const rows =
    shouldPaginate && safePage !== page
      ? await db.registration.findMany({
          where,
          orderBy,
          skip,
          take: pageSize,
        })
      : initialRows;

  const items: AdminRegistrationRowDto[] = rows.map((row, idx) => {
    const answers = toAnswersRecord(row.answers);
    const formattedAnswers: Record<string, string> = {};
    for (const field of customFields) {
      formattedAnswers[field.id] = formatDynamicAnswerDisplay(
        field,
        answers[field.id],
      );
    }

    return {
      id: row.id,
      rowNumber: skip + idx + 1,
      eventId: row.eventId,
      fullName: row.fullName,
      email: row.email,
      status: row.status,
      checkedIn: row.checkedInAt !== null,
      checkedInAt: row.checkedInAt ? row.checkedInAt.toISOString() : null,
      answers,
      formattedAnswers,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  });

  const remainingSlots = computeRemainingSlots(event.capacity, confirmedCount);
  const registrationAvailability = computeRegistrationAvailability({
    status: event.status,
    registrationEnabled: event.registrationEnabled,
    eventDate: event.eventDate,
    capacity: event.capacity,
    confirmedCount,
  });

  return {
    event: {
      id: event.id,
      title: event.title,
      slug: event.slug,
      status: event.status,
      capacity: event.capacity,
      confirmedCount,
      cancelledCount,
      checkedInCount,
      remainingSlots,
      registrationEnabled: event.registrationEnabled,
      registrationAvailability,
    },
    customFields,
    items,
    meta: {
      page: safePage,
      pageSize: shouldPaginate ? pageSize : Math.max(1, total),
      total,
      totalPages,
    },
  };
}

/**
 * Loads a single registration detail scoped strictly to `eventId` (prevents cross-event IDOR).
 */
export async function getAdminRegistrationById(
  eventId: string,
  registrationId: string,
): Promise<AdminRegistrationDetailDto> {
  if (!isValidUuid(eventId)) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }
  if (!isValidUuid(registrationId)) {
    throw new AppError(
      "REGISTRATION_NOT_FOUND",
      "Không tìm thấy thông tin đăng ký runner.",
      404,
    );
  }

  const [event, registration] = await Promise.all([
    db.event.findUnique({ where: { id: eventId } }),
    db.registration.findFirst({
      where: { id: registrationId, eventId },
    }),
  ]);

  if (!event) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }
  if (!registration) {
    throw new AppError(
      "REGISTRATION_NOT_FOUND",
      "Không tìm thấy thông tin đăng ký runner.",
      404,
    );
  }

  const formSchema = resolveEventFormSchema(event.formSchema);
  const customFields = formSchema.fields.filter((field) => !field.isSystem);
  const answers = toAnswersRecord(registration.answers);

  const fieldAnswers: AdminRegistrationDetailFieldAnswer[] = customFields.map(
    (field) => ({
      fieldId: field.id,
      label: field.label,
      type: field.type,
      required: field.required,
      rawValue: answers[field.id] ?? null,
      displayValue: formatDynamicAnswerDisplay(field, answers[field.id]),
    }),
  );

  return {
    id: registration.id,
    eventId: event.id,
    eventTitle: event.title,
    eventSlug: event.slug,
    fullName: registration.fullName,
    email: registration.email,
    status: registration.status,
    checkedIn: registration.checkedInAt !== null,
    checkedInAt: registration.checkedInAt
      ? registration.checkedInAt.toISOString()
      : null,
    createdAt: registration.createdAt.toISOString(),
    updatedAt: registration.updatedAt.toISOString(),
    fieldAnswers,
  };
}

/**
 * Soft-cancels a runner registration inside PostgreSQL event-level lock (`FOR UPDATE`).
 *
 * Enforces Business Rules:
 * - Never hard-deletes registrations (`status = CANCELLED` only).
 * - Updates remaining slots cleanly without ever touching `events.registrationEnabled`.
 * - Does not reopen manually closed or expired registration forms.
 */
export async function cancelAdminRegistration(
  eventId: string,
  registrationId: string,
): Promise<CancelAdminRegistrationResult> {
  if (!isValidUuid(registrationId)) {
    throw new AppError(
      "REGISTRATION_NOT_FOUND",
      "Không tìm thấy thông tin đăng ký runner.",
      404,
    );
  }

  return withEventLock(eventId, async ({ tx, event, confirmedCount }) => {
    const registration = await tx.registration.findFirst({
      where: {
        id: registrationId,
        eventId: event.id,
      },
    });

    if (!registration) {
      throw new AppError(
        "REGISTRATION_NOT_FOUND",
        "Không tìm thấy thông tin đăng ký runner.",
        404,
      );
    }

    if (registration.status === "CANCELLED") {
      throw new AppError(
        "REGISTRATION_ALREADY_CANCELLED",
        "Đăng ký này đã được hủy trước đó.",
        409,
      );
    }

    const updated = await tx.registration.update({
      where: { id: registration.id },
      data: {
        status: "CANCELLED",
        checkedInAt: null,
      },
    });

    const nextConfirmedCount = Math.max(0, confirmedCount - 1);
    const [cancelledCount, checkedInCount] = await Promise.all([
      tx.registration.count({
        where: {
          eventId: event.id,
          status: "CANCELLED",
        },
      }),
      tx.registration.count({
        where: {
          eventId: event.id,
          status: "CONFIRMED",
          checkedInAt: { not: null },
        },
      }),
    ]);

    const remainingSlots = computeRemainingSlots(
      event.capacity,
      nextConfirmedCount,
    );
    const registrationAvailability = computeRegistrationAvailability({
      status: event.status,
      registrationEnabled: event.registrationEnabled,
      eventDate: event.eventDate,
      capacity: event.capacity,
      confirmedCount: nextConfirmedCount,
    });

    return {
      registration: {
        id: updated.id,
        eventId: updated.eventId,
        fullName: updated.fullName,
        email: updated.email,
        status: updated.status,
        checkedIn: false,
        checkedInAt: null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
      event: {
        id: event.id,
        title: event.title,
        slug: event.slug,
        status: event.status,
        capacity: event.capacity,
        confirmedCount: nextConfirmedCount,
        cancelledCount,
        checkedInCount,
        remainingSlots,
        registrationEnabled: event.registrationEnabled,
        registrationAvailability,
      },
    };
  });
}

/**
 * Marks or unmarks a CONFIRMED runner as checked in on race day inside an event lock.
 * Blocks check-in on CANCELLED registrations and preserves cross-event IDOR protection.
 */
export async function setAdminRegistrationCheckIn(
  eventId: string,
  registrationId: string,
  checkedIn: boolean,
  now: Date = new Date(),
): Promise<SetAdminRegistrationCheckInResult> {
  if (!isValidUuid(registrationId)) {
    throw new AppError(
      "REGISTRATION_NOT_FOUND",
      "Không tìm thấy thông tin đăng ký runner.",
      404,
    );
  }

  return withEventLock(eventId, async ({ tx, event, confirmedCount }) => {
    const registration = await tx.registration.findFirst({
      where: {
        id: registrationId,
        eventId: event.id,
      },
    });

    if (!registration) {
      throw new AppError(
        "REGISTRATION_NOT_FOUND",
        "Không tìm thấy thông tin đăng ký runner.",
        404,
      );
    }

    if (registration.status === "CANCELLED") {
      throw new AppError(
        "REGISTRATION_CANCELLED",
        "Không thể check-in cho runner đã hủy đăng ký.",
        409,
      );
    }

    const nextCheckedInAt = checkedIn ? (registration.checkedInAt ?? now) : null;

    const updated = await tx.registration.update({
      where: { id: registration.id },
      data: {
        checkedInAt: nextCheckedInAt,
      },
    });

    const [cancelledCount, checkedInCount] = await Promise.all([
      tx.registration.count({
        where: {
          eventId: event.id,
          status: "CANCELLED",
        },
      }),
      tx.registration.count({
        where: {
          eventId: event.id,
          status: "CONFIRMED",
          checkedInAt: { not: null },
        },
      }),
    ]);

    const remainingSlots = computeRemainingSlots(
      event.capacity,
      confirmedCount,
    );
    const registrationAvailability = computeRegistrationAvailability({
      status: event.status,
      registrationEnabled: event.registrationEnabled,
      eventDate: event.eventDate,
      capacity: event.capacity,
      confirmedCount,
    });

    return {
      registration: {
        id: updated.id,
        eventId: updated.eventId,
        fullName: updated.fullName,
        email: updated.email,
        status: updated.status,
        checkedIn: updated.checkedInAt !== null,
        checkedInAt: updated.checkedInAt
          ? updated.checkedInAt.toISOString()
          : null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
      event: {
        id: event.id,
        title: event.title,
        slug: event.slug,
        status: event.status,
        capacity: event.capacity,
        confirmedCount,
        cancelledCount,
        checkedInCount,
        remainingSlots,
        registrationEnabled: event.registrationEnabled,
        registrationAvailability,
      },
    };
  });
}

/**
 * Generates an `.xlsx` Buffer for all registrations matching the current
 * search & filter parameters (ignoring pagination).
 */
export async function exportAdminEventRegistrationsExcel(
  eventId: string,
  rawQuery: Record<string, unknown>,
  now: Date = new Date(),
): Promise<{ buffer: Buffer; filename: string; exportedCount: number }> {
  const result = await listAdminEventRegistrations(eventId, rawQuery, {
    paginate: false,
    now,
  });

  const buffer = await buildRegistrationsExcelBuffer({
    eventTitle: result.event.title,
    customFields: result.customFields,
    rows: result.items.map((item) => ({
      fullName: item.fullName,
      email: item.email,
      status: item.status,
      answers: item.answers,
      checkedInAt: item.checkedInAt,
      createdAt: item.createdAt,
    })),
  });

  const filename = buildRegistrationsExportFilename(result.event.slug, now);

  return {
    buffer,
    filename,
    exportedCount: result.items.length,
  };
}

export interface AdminDashboardData extends AdminDashboardSummary {
  featuredEventStats: AdminEventStatsDto | null;
}

/**
 * Loads global Admin Dashboard KPIs plus detailed registration statistics
 * (daily trends & categorical breakdowns) for the featured event.
 */
export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const summary = await getAdminDashboardSummary();
  const featuredEventStats = summary.featuredEvent
    ? await getAdminEventStats(summary.featuredEvent.id)
    : null;

  return {
    ...summary,
    featuredEventStats,
  };
}
