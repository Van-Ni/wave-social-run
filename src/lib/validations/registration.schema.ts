import { z } from "zod";

export const ADMIN_REGISTRATION_STATUS_FILTERS = [
  "ALL",
  "CONFIRMED",
  "CANCELLED",
] as const;

export type AdminRegistrationStatusFilter =
  (typeof ADMIN_REGISTRATION_STATUS_FILTERS)[number];

export const ADMIN_REGISTRATION_CHECKIN_FILTERS = [
  "ALL",
  "CHECKED_IN",
  "NOT_CHECKED_IN",
] as const;

export type AdminRegistrationCheckInFilter =
  (typeof ADMIN_REGISTRATION_CHECKIN_FILTERS)[number];

export const ADMIN_REGISTRATION_SORT_FIELDS = [
  "createdAt",
  "fullName",
  "email",
  "status",
  "checkedInAt",
] as const;

export type AdminRegistrationSortBy =
  (typeof ADMIN_REGISTRATION_SORT_FIELDS)[number];

const answerFilterValueSchema = z.union([
  z.string().trim().max(200),
  z.array(z.string().trim().min(1).max(200)).min(1).max(30),
]);

export const listAdminRegistrationsQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  status: z.enum(ADMIN_REGISTRATION_STATUS_FILTERS).optional().default("ALL"),
  checkIn: z
    .enum(ADMIN_REGISTRATION_CHECKIN_FILTERS)
    .optional()
    .default("ALL"),
  answerFilters: z
    .record(z.string().trim().min(1).max(120), answerFilterValueSchema)
    .optional()
    .default({}),
  sortBy: z
    .enum(ADMIN_REGISTRATION_SORT_FIELDS)
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).max(10_000).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const toggleAdminCheckInSchema = z
  .object({
    checkedIn: z.boolean({
      required_error: "Thiếu trạng thái check-in.",
      invalid_type_error: "Trạng thái check-in không hợp lệ.",
    }),
  })
  .strict();

export type ListAdminRegistrationsQuery = z.infer<
  typeof listAdminRegistrationsQuerySchema
>;

const ANSWER_PARAM_REGEX = /^answer\[([^\]]+)\]$/;

/**
 * Extracts query parameters (including dynamic `answer[fieldId]=value` filters)
 * from URLSearchParams for both list and export admin endpoints.
 */
export function parseAdminRegistrationsSearchParams(
  searchParams: URLSearchParams,
): Record<string, unknown> {
  const answerFilters: Record<string, string | string[]> = {};

  for (const [key, value] of searchParams.entries()) {
    const match = ANSWER_PARAM_REGEX.exec(key);
    if (match && match[1]) {
      const fieldId = match[1];
      const trimmedVal = value.trim();
      if (trimmedVal.length > 0 && trimmedVal !== "ALL") {
        const existing = answerFilters[fieldId];
        if (existing === undefined) {
          answerFilters[fieldId] = trimmedVal;
        } else if (Array.isArray(existing)) {
          if (!existing.includes(trimmedVal)) {
            existing.push(trimmedVal);
          }
        } else if (existing !== trimmedVal) {
          answerFilters[fieldId] = [existing, trimmedVal];
        }
      }
    }
  }

  return {
    search: searchParams.get("search") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    checkIn: searchParams.get("checkIn") ?? undefined,
    answerFilters,
    sortBy: searchParams.get("sortBy") ?? undefined,
    sortOrder: searchParams.get("sortOrder") ?? undefined,
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  };
}

