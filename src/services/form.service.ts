import type { EventStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError, formatZodFieldErrors } from "@/lib/errors";
import { isValidUuid, withEventLock } from "@/lib/event-lock";
import {
  validateFormSchemaIntegrity,
  type FormUsageSnapshot,
} from "@/lib/form-integrity";
import {
  createDefaultFormSchema,
  normalizeStoredFormSchema,
  type FormSchema,
} from "@/lib/form-schema";
import { updateEventFormPayloadSchema } from "@/lib/validations/form.schema";

export interface AdminEventFormIntegrityDto {
  hasRegistrations: boolean;
  totalRegistrations: number;
  confirmedRegistrations: number;
  usedFieldIds: string[];
  answeredCountsByField: Record<string, number>;
  usedOptionIdsByField: Record<string, string[]>;
}

export interface AdminEventFormDto {
  event: {
    id: string;
    title: string;
    slug: string;
    status: EventStatus;
    updatedAt: string;
  };
  formSchema: FormSchema;
  revision: string;
  integrity: AdminEventFormIntegrityDto;
}

type DbExecutor = Prisma.TransactionClient | typeof db;

async function queryFormUsageSnapshot(
  executor: DbExecutor,
  eventId: string,
  totalRegistrations: number,
  confirmedRegistrations: number,
): Promise<FormUsageSnapshot> {
  if (totalRegistrations <= 0) {
    return {
      totalRegistrations: 0,
      confirmedRegistrations: 0,
      answeredCountsByField: {},
      usedOptionIdsByField: {},
    };
  }

  const [answeredRows, optionRows] = await Promise.all([
    executor.$queryRaw<Array<{ field_id: string; answered_count: number }>>`
      SELECT
        kv.key AS field_id,
        COUNT(*)::int AS answered_count
      FROM registrations,
        LATERAL jsonb_each(registrations.answers) AS kv(key, val)
      WHERE registrations.event_id = ${eventId}::uuid
        AND kv.val IS NOT NULL
        AND kv.val <> 'null'::jsonb
        AND kv.val <> '""'::jsonb
        AND kv.val <> '[]'::jsonb
      GROUP BY kv.key
    `,
    executor.$queryRaw<Array<{ field_id: string; option_id: string }>>`
      SELECT DISTINCT
        kv.key AS field_id,
        opt.val AS option_id
      FROM registrations,
        LATERAL jsonb_each(registrations.answers) AS kv(key, raw_val),
        LATERAL (
          SELECT jsonb_array_elements_text(kv.raw_val) AS val
          WHERE jsonb_typeof(kv.raw_val) = 'array'
          UNION ALL
          SELECT kv.raw_val #>> '{}' AS val
          WHERE jsonb_typeof(kv.raw_val) = 'string'
            AND (kv.raw_val #>> '{}') <> ''
        ) AS opt
      WHERE registrations.event_id = ${eventId}::uuid
    `,
  ]);

  const answeredCountsByField: Record<string, number> = {};
  for (const row of answeredRows) {
    answeredCountsByField[row.field_id] = Number(row.answered_count);
  }

  const usedOptionIdsByField: Record<string, string[]> = {};
  for (const row of optionRows) {
    const existing = usedOptionIdsByField[row.field_id] ?? [];
    if (!existing.includes(row.option_id)) {
      existing.push(row.option_id);
    }
    usedOptionIdsByField[row.field_id] = existing;
  }

  return {
    totalRegistrations,
    confirmedRegistrations,
    answeredCountsByField,
    usedOptionIdsByField,
  };
}

function buildIntegrityDto(
  usage: FormUsageSnapshot,
): AdminEventFormIntegrityDto {
  return {
    hasRegistrations: usage.totalRegistrations > 0,
    totalRegistrations: usage.totalRegistrations,
    confirmedRegistrations: usage.confirmedRegistrations,
    usedFieldIds: Object.keys(usage.answeredCountsByField),
    answeredCountsByField: usage.answeredCountsByField,
    usedOptionIdsByField: usage.usedOptionIdsByField,
  };
}

export async function getEventForm(eventId: string): Promise<AdminEventFormDto> {
  if (!isValidUuid(eventId)) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const event = await db.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      formSchema: true,
      updatedAt: true,
    },
  });

  if (!event) {
    throw new AppError("EVENT_NOT_FOUND", "Không tìm thấy sự kiện.", 404);
  }

  const [totalRegistrations, confirmedRegistrations] = await Promise.all([
    db.registration.count({ where: { eventId: event.id } }),
    db.registration.count({
      where: { eventId: event.id, status: "CONFIRMED" },
    }),
  ]);

  const usage = await queryFormUsageSnapshot(
    db,
    event.id,
    totalRegistrations,
    confirmedRegistrations,
  );

  const normalizedSchema =
    normalizeStoredFormSchema(event.formSchema) ?? createDefaultFormSchema();
  const updatedAtIso = event.updatedAt.toISOString();

  return {
    event: {
      id: event.id,
      title: event.title,
      slug: event.slug,
      status: event.status,
      updatedAt: updatedAtIso,
    },
    formSchema: normalizedSchema,
    revision: updatedAtIso,
    integrity: buildIntegrityDto(usage),
  };
}

export async function updateEventForm(
  eventId: string,
  rawInput: unknown,
): Promise<AdminEventFormDto> {
  const parsed = updateEventFormPayloadSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    throw new AppError(
      "VALIDATION_ERROR",
      firstIssue ?? "Cấu hình form đăng ký không hợp lệ.",
      400,
      formatZodFieldErrors(parsed.error),
    );
  }

  const { formSchema: nextSchema, expectedRevision } = parsed.data;

  return withEventLock(eventId, async ({ tx, event, confirmedCount }) => {
    const currentRevision = event.updatedAt.toISOString();

    if (expectedRevision && expectedRevision !== currentRevision) {
      throw new AppError(
        "FORM_VERSION_CONFLICT",
        "Form đăng ký đã được cập nhật ở một phiên làm việc khác. Vui lòng tải lại dữ liệu mới nhất trước khi lưu.",
        409,
      );
    }

    const totalRegistrations = await tx.registration.count({
      where: { eventId: event.id },
    });

    const usage = await queryFormUsageSnapshot(
      tx,
      event.id,
      totalRegistrations,
      confirmedCount,
    );

    const previousSchema =
      normalizeStoredFormSchema(event.formSchema) ?? createDefaultFormSchema();

    const integrityResult = validateFormSchemaIntegrity({
      previousSchema,
      nextSchema,
      usage,
    });

    if (!integrityResult.ok) {
      throw new AppError(
        "FORM_SCHEMA_CONFLICT",
        integrityResult.message,
        409,
        integrityResult.details,
      );
    }

    const updated = await tx.event.update({
      where: { id: event.id },
      data: {
        formSchema: nextSchema as unknown as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        updatedAt: true,
      },
    });

    const updatedAtIso = updated.updatedAt.toISOString();

    return {
      event: {
        id: updated.id,
        title: updated.title,
        slug: updated.slug,
        status: updated.status,
        updatedAt: updatedAtIso,
      },
      formSchema: nextSchema,
      revision: updatedAtIso,
      integrity: buildIntegrityDto(usage),
    };
  });
}

