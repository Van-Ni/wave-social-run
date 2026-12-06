import { Prisma, type Event, type EventStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError, formatZodFieldErrors } from "@/lib/errors";
import { isValidUuid, withEventLock } from "@/lib/event-lock";
import {
  computeRegistrationAvailability,
  computeRemainingSlots,
  type RegistrationAvailability,
} from "@/lib/events";
import { createDefaultFormSchema } from "@/lib/form-schema";
import {
  createEventSchema,
  listAdminEventsQuerySchema,
  updateEventSchema,
} from "@/lib/validations/event.schema";
import { isValidPublishableFormSchema } from "@/lib/validations/form.schema";

export interface AdminEventDto {
  id: string;
  title: string;
  slug: string;
  description: string;
  location: string;
  eventDate: string | null;
  capacity: number;
  status: EventStatus;
  registrationEnabled: boolean;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  bannerUrl: string | null;
  formSchema: Prisma.JsonValue;
  registeredCount: number;
  remainingSlots: number;
  registrationAvailability: RegistrationAvailability;
  hasIncompleteSchedule: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedAdminEvents {
  items: AdminEventDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminDashboardSummary {
  totalEvents: number;
  publishedEvents: number;
  openRegistrationEvents: number;
  totalConfirmedRunners: number;
  featuredEvent: AdminEventDto | null;
  recentEvents: AdminEventDto[];
}

function toAdminEventDto(
  event: Event,
  confirmedCount: number,
  now: Date = new Date(),
): AdminEventDto {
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
    title: event.title,
    slug: event.slug,
    description: event.description,
    location: event.location,
    eventDate: event.eventDate ? event.eventDate.toISOString() : null,
    capacity: event.capacity,
    status: event.status,
    registrationEnabled: event.registrationEnabled,
    registrationOpenAt: event.registrationOpenAt
      ? event.registrationOpenAt.toISOString()
      : null,
    registrationCloseAt: event.registrationCloseAt
      ? event.registrationCloseAt.toISOString()
      : null,
    bannerUrl: event.bannerUrl,
    formSchema: event.formSchema,
    registeredCount: confirmedCount,
    remainingSlots,
    registrationAvailability,
    hasIncompleteSchedule:
      !event.eventDate ||
      !event.registrationOpenAt ||
      !event.registrationCloseAt,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

function validateScheduleCompleteForPublish(event: Event): void {
  if (!event.title.trim() || !event.location.trim() || event.capacity <= 0) {
    throw new AppError(
      "INVALID_EVENT_FOR_PUBLISH",
      "Sự kiện thiếu thông tin bắt buộc hoặc số lượng tối đa không hợp lệ.",
      400,
    );
  }

  if (
    !event.eventDate ||
    !event.registrationOpenAt ||
    !event.registrationCloseAt
  ) {
    throw new AppError(
      "INCOMPLETE_EVENT_SCHEDULE",
      "Vui lòng nhập đầy đủ ngày chạy và thời gian mở/đóng đăng ký trước khi Publish.",
      400,
    );
  }

  if (event.registrationOpenAt.getTime() >= event.registrationCloseAt.getTime()) {
    throw new AppError(
      "INVALID_REGISTRATION_PERIOD",
      "Thời gian mở đăng ký phải trước thời gian đóng đăng ký.",
      400,
    );
  }

  if (event.registrationCloseAt.getTime() > event.eventDate.getTime()) {
    throw new AppError(
      "INVALID_REGISTRATION_PERIOD",
      "Thời gian đóng đăng ký không được sau thời gian diễn ra sự kiện.",
      400,
    );
  }

  if (!isValidPublishableFormSchema(event.formSchema)) {
    throw new AppError(
      "INVALID_FORM_SCHEMA",
      "Cấu hình form đăng ký không hợp lệ. Vui lòng kiểm tra lại Form Builder trước khi Publish hoặc mở đăng ký.",
      400,
    );
  }
}

export async function listAdminEvents(
  rawQuery: Record<string, unknown>,
): Promise<PaginatedAdminEvents> {
  const parsed = listAdminEventsQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Tham số tìm kiếm hoặc lọc không hợp lệ.",
      400,
      formatZodFieldErrors(parsed.error),
    );
  }

  const { search, status, registrationStatus, sortBy, sortOrder, page, pageSize } =
    parsed.data;

  const where: Prisma.EventWhereInput = {
    ...(status !== "ALL" ? { status } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { slug: { contains: search, mode: "insensitive" } },
            { location: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const rows = await db.event.findMany({
    where,
    include: {
      _count: {
        select: {
          registrations: {
            where: { status: "CONFIRMED" },
          },
        },
      },
    },
    orderBy:
      sortBy === "createdAt"
        ? { createdAt: sortOrder }
        : [{ eventDate: { sort: sortOrder, nulls: "first" } }, { createdAt: "desc" }],
  });

  const now = new Date();
  let mapped = rows.map((row) =>
    toAdminEventDto(row, row._count.registrations, now),
  );

  if (registrationStatus !== "ALL") {
    mapped = mapped.filter(
      (item) => item.registrationAvailability === registrationStatus,
    );
  }

  const total = mapped.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = mapped.slice(start, start + pageSize);

  return {
    items,
    meta: {
      page: safePage,
      pageSize,
      total,
      totalPages,
    },
  };
}

export async function getAdminEventById(id: string): Promise<AdminEventDto> {
  if (!isValidUuid(id)) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const row = await db.event.findUnique({
    where: { id },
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

  if (!row) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  return toAdminEventDto(row, row._count.registrations);
}

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  const rows = await db.event.findMany({
    include: {
      _count: {
        select: {
          registrations: {
            where: { status: "CONFIRMED" },
          },
        },
      },
    },
    orderBy: [{ eventDate: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }],
  });

  const now = new Date();
  const events = rows.map((row) =>
    toAdminEventDto(row, row._count.registrations, now),
  );

  const totalEvents = events.length;
  const publishedEvents = events.filter((e) => e.status === "PUBLISHED").length;
  const openRegistrationEvents = events.filter(
    (e) => e.registrationAvailability === "OPEN",
  ).length;
  const totalConfirmedRunners = events.reduce(
    (sum, e) => sum + e.registeredCount,
    0,
  );

  const featuredEvent =
    events.find((e) => e.registrationAvailability === "OPEN") ??
    events.find((e) => e.status === "PUBLISHED") ??
    events[0] ??
    null;

  return {
    totalEvents,
    publishedEvents,
    openRegistrationEvents,
    totalConfirmedRunners,
    featuredEvent,
    recentEvents: events.slice(0, 5),
  };
}

export async function createEvent(rawInput: unknown): Promise<AdminEventDto> {
  const parsed = createEventSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Thông tin sự kiện không hợp lệ.",
      400,
      formatZodFieldErrors(parsed.error),
    );
  }

  const existing = await db.event.findUnique({
    where: { slug: parsed.data.slug },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      "DUPLICATE_SLUG",
      "Slug này đã được sử dụng cho một sự kiện khác.",
      409,
      { slug: ["Slug này đã tồn tại. Vui lòng chọn slug khác."] },
    );
  }

  try {
    // New events are always created as DRAFT with registration disabled by default.
    const created = await db.event.create({
      data: {
        title: parsed.data.title,
        slug: parsed.data.slug,
        description: parsed.data.description,
        location: parsed.data.location,
        eventDate: parsed.data.eventDate,
        capacity: parsed.data.capacity,
        status: "DRAFT",
        registrationEnabled: false,
        registrationOpenAt: parsed.data.registrationOpenAt,
        registrationCloseAt: parsed.data.registrationCloseAt,
        bannerUrl: parsed.data.bannerUrl,
        formSchema:
          createDefaultFormSchema() as unknown as Prisma.InputJsonValue,
      },
    });

    return toAdminEventDto(created, 0);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "DUPLICATE_SLUG",
        "Slug này đã được sử dụng cho một sự kiện khác.",
        409,
        { slug: ["Slug này đã tồn tại. Vui lòng chọn slug khác."] },
      );
    }
    throw error;
  }
}

export async function updateEvent(
  id: string,
  rawInput: unknown,
): Promise<AdminEventDto> {
  const parsed = updateEventSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Thông tin cập nhật sự kiện không hợp lệ.",
      400,
      formatZodFieldErrors(parsed.error),
    );
  }

  return withEventLock(id, async ({ tx, event, confirmedCount }) => {
    if (
      parsed.data.slug !== undefined &&
      parsed.data.slug !== event.slug &&
      event.status !== "DRAFT"
    ) {
      throw new AppError(
        "SLUG_LOCKED",
        "Không thể thay đổi slug sau khi sự kiện đã được publish hoặc lưu trữ.",
        409,
        { slug: ["Slug đã bị khóa sau khi sự kiện công khai."] },
      );
    }

    if (parsed.data.capacity < confirmedCount) {
      throw new AppError(
        "CAPACITY_CONFLICT",
        `Không thể giảm giới hạn người tham gia xuống dưới ${confirmedCount} runner đã đăng ký hợp lệ.`,
        409,
        {
          capacity: [
            `Số lượng tối đa phải lớn hơn hoặc bằng ${confirmedCount} (số runner đã xác nhận).`,
          ],
        },
      );
    }

    const nextSlug =
      event.status === "DRAFT" && parsed.data.slug
        ? parsed.data.slug
        : event.slug;

    if (nextSlug !== event.slug) {
      const slugConflict = await tx.event.findUnique({
        where: { slug: nextSlug },
        select: { id: true },
      });
      if (slugConflict) {
        throw new AppError(
          "DUPLICATE_SLUG",
          "Slug này đã được sử dụng cho một sự kiện khác.",
          409,
          { slug: ["Slug này đã tồn tại. Vui lòng chọn slug khác."] },
        );
      }
    }

    try {
      const updated = await tx.event.update({
        where: { id: event.id },
        data: {
          title: parsed.data.title,
          slug: nextSlug,
          description: parsed.data.description,
          location: parsed.data.location,
          eventDate: parsed.data.eventDate,
          capacity: parsed.data.capacity,
          registrationOpenAt: parsed.data.registrationOpenAt,
          registrationCloseAt: parsed.data.registrationCloseAt,
          bannerUrl: parsed.data.bannerUrl,
        },
      });

      return toAdminEventDto(updated, confirmedCount);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(
          "DUPLICATE_SLUG",
          "Slug này đã được sử dụng cho một sự kiện khác.",
          409,
          { slug: ["Slug này đã tồn tại. Vui lòng chọn slug khác."] },
        );
      }
      throw error;
    }
  });
}

async function generateUniqueDuplicateSlug(baseSlug: string): Promise<string> {
  const cleanBase = baseSlug.replace(/-copy(?:-\d+)?$/, "").slice(0, 105);
  let candidate = `${cleanBase}-copy`;
  let counter = 2;

  while (true) {
    const existing = await db.event.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
    candidate = `${cleanBase}-copy-${counter}`;
    counter += 1;
  }
}

export async function duplicateEvent(id: string): Promise<AdminEventDto> {
  if (!isValidUuid(id)) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const source = await db.event.findUnique({
    where: { id },
  });

  if (!source) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const newSlug = await generateUniqueDuplicateSlug(source.slug);
  const baseTitle = source.title.replace(/\s*\(Copy\)$/i, "");
  const suggestedTitle = `${baseTitle.slice(0, 193)} (Copy)`;
  const clonedFormSchema = structuredClone(
    source.formSchema,
  ) as Prisma.InputJsonValue;

  // Never copy old dates, registration status, or registrations.
  const duplicated = await db.event.create({
    data: {
      title: suggestedTitle,
      slug: newSlug,
      description: source.description,
      location: source.location,
      capacity: source.capacity,
      bannerUrl: source.bannerUrl,
      formSchema: clonedFormSchema,
      status: "DRAFT",
      registrationEnabled: false,
      eventDate: null,
      registrationOpenAt: null,
      registrationCloseAt: null,
    },
  });

  return toAdminEventDto(duplicated, 0);
}

export async function publishEvent(id: string): Promise<AdminEventDto> {
  return withEventLock(id, async ({ tx, event, confirmedCount }) => {
    if (event.status === "ARCHIVED") {
      throw new AppError(
        "INVALID_STATUS_TRANSITION",
        "Không thể Publish sự kiện đã lưu trữ (Archived). Hãy sao chép sự kiện nếu muốn tổ chức kỳ mới.",
        409,
      );
    }

    validateScheduleCompleteForPublish(event);

    // Publishing never automatically enables registration.
    const updated = await tx.event.update({
      where: { id: event.id },
      data: {
        status: "PUBLISHED",
      },
    });

    return toAdminEventDto(updated, confirmedCount);
  });
}

export async function unpublishEvent(id: string): Promise<AdminEventDto> {
  return withEventLock(id, async ({ tx, event, confirmedCount }) => {
    if (event.status !== "PUBLISHED") {
      throw new AppError(
        "INVALID_STATUS_TRANSITION",
        "Chỉ có thể hủy công khai (Unpublish) sự kiện đang ở trạng thái Published.",
        409,
      );
    }

    const updated = await tx.event.update({
      where: { id: event.id },
      data: {
        status: "DRAFT",
        registrationEnabled: false,
      },
    });

    return toAdminEventDto(updated, confirmedCount);
  });
}

export async function archiveEvent(id: string): Promise<AdminEventDto> {
  return withEventLock(id, async ({ tx, event, confirmedCount }) => {
    if (event.status === "ARCHIVED") {
      return toAdminEventDto(event, confirmedCount);
    }

    const updated = await tx.event.update({
      where: { id: event.id },
      data: {
        status: "ARCHIVED",
        registrationEnabled: false,
      },
    });

    return toAdminEventDto(updated, confirmedCount);
  });
}

export async function openRegistration(id: string): Promise<AdminEventDto> {
  return withEventLock(id, async ({ tx, event, confirmedCount }) => {
    if (event.status !== "PUBLISHED") {
      throw new AppError(
        "EVENT_NOT_PUBLISHED",
        "Chỉ có thể mở đăng ký cho sự kiện đã được Publish.",
        409,
      );
    }

    validateScheduleCompleteForPublish(event);

    const now = new Date();
    if (
      event.registrationCloseAt &&
      now.getTime() > event.registrationCloseAt.getTime()
    ) {
      throw new AppError(
        "REGISTRATION_PERIOD_EXPIRED",
        "Đã quá thời hạn đóng đăng ký. Vui lòng cập nhật thời gian đăng ký trước khi mở lại.",
        409,
      );
    }

    if (confirmedCount >= event.capacity) {
      throw new AppError(
        "EVENT_SOLD_OUT",
        "Sự kiện đã đạt đủ số lượng tối đa. Hãy tăng giới hạn người tham gia nếu muốn mở thêm suất.",
        409,
      );
    }

    const updated = await tx.event.update({
      where: { id: event.id },
      data: {
        registrationEnabled: true,
      },
    });

    return toAdminEventDto(updated, confirmedCount, now);
  });
}

export async function closeRegistration(id: string): Promise<AdminEventDto> {
  return withEventLock(id, async ({ tx, event, confirmedCount }) => {
    if (event.status === "ARCHIVED") {
      throw new AppError(
        "INVALID_STATUS_TRANSITION",
        "Sự kiện đã được lưu trữ và đã đóng đăng ký.",
        409,
      );
    }

    const updated = await tx.event.update({
      where: { id: event.id },
      data: {
        registrationEnabled: false,
      },
    });

    return toAdminEventDto(updated, confirmedCount);
  });
}

export interface PublicEventSafeDto {
  id: string;
  slug: string;
  title: string;
  description: string;
  location: string;
  eventDate: string;
  registrationOpenAt: string;
  registrationCloseAt: string;
  bannerUrl: string | null;
  status: "PUBLISHED" | "ARCHIVED";
  registrationAvailability: RegistrationAvailability;
}

/**
 * Public-safe event lookup by slug. Never returns runner PII and returns
 * `{ blockedDraft: true }` for DRAFT events so public routes return HTTP 404.
 */
export async function getPublicEventBySlug(
  slug: string,
): Promise<
  | { kind: "not_found" }
  | { kind: "draft" }
  | { kind: "event"; event: PublicEventSafeDto }
> {
  const row = await db.event.findUnique({
    where: { slug },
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

  if (!row) {
    return { kind: "not_found" };
  }

  if (row.status === "DRAFT") {
    return { kind: "draft" };
  }

  if (!row.eventDate || !row.registrationOpenAt || !row.registrationCloseAt) {
    return { kind: "not_found" };
  }

  const registrationAvailability = computeRegistrationAvailability({
    status: row.status,
    registrationEnabled: row.registrationEnabled,
    eventDate: row.eventDate,
    registrationOpenAt: row.registrationOpenAt,
    registrationCloseAt: row.registrationCloseAt,
    capacity: row.capacity,
    confirmedCount: row._count.registrations,
  });

  return {
    kind: "event",
    event: {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      location: row.location,
      eventDate: row.eventDate.toISOString(),
      registrationOpenAt: row.registrationOpenAt.toISOString(),
      registrationCloseAt: row.registrationCloseAt.toISOString(),
      bannerUrl: row.bannerUrl,
      status: row.status,
      registrationAvailability,
    },
  };
}

