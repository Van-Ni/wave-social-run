import { z } from "zod";
import { parseVietnamDateTimeInput } from "@/lib/date";
import { isValidBannerUrl, isValidLocationMapUrl } from "@/lib/events";

export const eventSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug phải có ít nhất 3 ký tự.")
  .max(120, "Slug tối đa 120 ký tự.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang (-).",
  );

const dateTimeFieldSchema = z
  .string()
  .trim()
  .min(1, "Vui lòng chọn ngày và giờ.")
  .transform((value, ctx) => {
    try {
      return parseVietnamDateTimeInput(value);
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Định dạng ngày giờ không hợp lệ.",
      });
      return z.NEVER;
    }
  });

const optionalBannerUrlSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (typeof val !== "string") return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  .refine((val) => val === null || isValidBannerUrl(val), {
    message:
      "Banner URL phải bắt đầu bằng http://, https:// hoặc đường dẫn tĩnh /images/...",
  });

const optionalLocationMapUrlSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (typeof val !== "string") return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  .refine((val) => val === null || val.length <= 2048, {
    message: "Link Google Maps tối đa 2.048 ký tự.",
  })
  .refine((val) => val === null || isValidLocationMapUrl(val), {
    message:
      "Vui lòng nhập đường dẫn Google Maps hợp lệ (ví dụ: https://maps.app.goo.gl/... hoặc https://www.google.com/maps/...).",
  });

const baseEventFields = {
  title: z
    .string()
    .trim()
    .min(2, "Tên sự kiện phải có ít nhất 2 ký tự.")
    .max(200, "Tên sự kiện tối đa 200 ký tự."),
  description: z
    .string()
    .trim()
    .max(10000, "Mô tả tối đa 10.000 ký tự.")
    .optional()
    .default(""),
  location: z
    .string()
    .trim()
    .min(2, "Địa điểm không được để trống.")
    .max(255, "Địa điểm tối đa 255 ký tự."),
  locationMapUrl: optionalLocationMapUrlSchema,
  eventDate: dateTimeFieldSchema,
  capacity: z.coerce
    .number({ invalid_type_error: "Số lượng tối đa phải là số nguyên." })
    .int("Số lượng tối đa phải là số nguyên.")
    .min(1, "Số lượng tối đa phải lớn hơn 0.")
    .max(100000, "Số lượng tối đa không hợp lệ."),
  bannerUrl: optionalBannerUrlSchema,
};

export const createEventSchema = z.object({
  ...baseEventFields,
  slug: eventSlugSchema.optional(),
  registrationEnabled: z.boolean().optional().default(false),
});

export const updateEventSchema = z.object({
  ...baseEventFields,
  slug: eventSlugSchema.optional(),
});

export const listAdminEventsQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  status: z
    .enum(["ALL", "DRAFT", "PUBLISHED", "ARCHIVED"])
    .optional()
    .default("ALL"),
  registrationStatus: z
    .enum(["ALL", "NOT_OPEN", "OPEN", "SOLD_OUT", "CLOSED"])
    .optional()
    .default("ALL"),
  sortBy: z.enum(["eventDate", "createdAt"]).optional().default("eventDate"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListAdminEventsQuery = z.infer<typeof listAdminEventsQuerySchema>;

