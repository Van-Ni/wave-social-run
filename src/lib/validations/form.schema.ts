import { z } from "zod";
import {
  FORM_SCHEMA_VERSION,
  MAX_CUSTOM_FIELDS,
  MAX_FIELD_DESCRIPTION_LENGTH,
  MAX_FIELD_LABEL_LENGTH,
  MAX_FIELD_PLACEHOLDER_LENGTH,
  MAX_OPTION_LABEL_LENGTH,
  MAX_OPTIONS_PER_FIELD,
  SYSTEM_FIELD_IDS,
  isSystemFieldId,
  normalizeStoredFormSchema,
  sortAndReindexFields,
  type FormField,
  type FormSchema,
} from "@/lib/form-schema";
import { sanitizeRichTextHtml } from "@/lib/rich-text";

const STABLE_ID_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/;
const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_REGEX = /^[0-9+\-\s().]{8,20}$/;
const DATA_URI_PATTERN = /data:[a-z]+\/[a-z0-9.+-]+;base64,/i;

function isValidIsoDateOnly(value: string): boolean {
  if (!ISO_DATE_ONLY_REGEX.test(value)) return false;
  const parts = value.split("-").map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (!year || !month || !day) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

const safeText = (maxLength: number, fieldLabel: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `${fieldLabel} không được vượt quá ${maxLength} ký tự.`)
    .refine(
      (value) => !DATA_URI_PATTERN.test(value),
      `${fieldLabel} không được chứa dữ liệu nhị phân hoặc hình ảnh.`,
    );

const optionalSafeText = (maxLength: number, fieldLabel: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `${fieldLabel} không được vượt quá ${maxLength} ký tự.`)
    .refine(
      (value) => !DATA_URI_PATTERN.test(value),
      `${fieldLabel} không được chứa dữ liệu nhị phân hoặc hình ảnh.`,
    )
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));

export const stableIdSchema = z
  .string()
  .trim()
  .regex(
    STABLE_ID_REGEX,
    "ID không hợp lệ (chỉ cho phép chữ cái, số, gạch dưới, gạch nối, dài 2–64 ký tự).",
  );

export const formFieldOptionSchema = z
  .object({
    id: stableIdSchema,
    label: safeText(MAX_OPTION_LABEL_LENGTH, "Nhãn lựa chọn").refine(
      (value) => value.length > 0,
      "Lựa chọn không được để trống.",
    ),
  })
  .strict();

const optionsListSchema = z
  .array(formFieldOptionSchema)
  .min(1, "Câu hỏi lựa chọn phải có ít nhất 1 phương án hợp lệ.")
  .max(
    MAX_OPTIONS_PER_FIELD,
    `Mỗi câu hỏi chỉ hỗ trợ tối đa ${MAX_OPTIONS_PER_FIELD} lựa chọn.`,
  )
  .superRefine((options, ctx) => {
    const seenIds = new Set<string>();
    options.forEach((option, index) => {
      if (seenIds.has(option.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index, "id"],
          message: `Trùng option ID "${option.id}".`,
        });
      }
      seenIds.add(option.id);
    });
  });

const textValidationSchema = z
  .object({
    minLength: z
      .number()
      .int("Độ dài tối thiểu phải là số nguyên.")
      .min(0, "Độ dài tối thiểu phải lớn hơn hoặc bằng 0.")
      .max(2000, "Độ dài tối thiểu quá lớn.")
      .optional(),
    maxLength: z
      .number()
      .int("Độ dài tối đa phải là số nguyên.")
      .min(1, "Độ dài tối đa phải lớn hơn 0.")
      .max(2000, "Độ dài tối đa không được vượt quá 2000 ký tự.")
      .optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (
      val.minLength !== undefined &&
      val.maxLength !== undefined &&
      val.minLength > val.maxLength
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxLength"],
        message: "Độ dài tối đa phải lớn hơn hoặc bằng độ dài tối thiểu.",
      });
    }
  })
  .optional()
  .transform((val) =>
    val && (val.minLength !== undefined || val.maxLength !== undefined)
      ? val
      : undefined,
  );

const numberValidationSchema = z
  .object({
    min: z.number().finite("Giá trị nhỏ nhất phải là số hợp lệ.").optional(),
    max: z.number().finite("Giá trị lớn nhất phải là số hợp lệ.").optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.min !== undefined && val.max !== undefined && val.min > val.max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["max"],
        message: "Giá trị lớn nhất phải lớn hơn hoặc bằng giá trị nhỏ nhất.",
      });
    }
  })
  .optional()
  .transform((val) =>
    val && (val.min !== undefined || val.max !== undefined) ? val : undefined,
  );

const dateValidationSchema = z
  .object({
    minDate: z
      .string()
      .trim()
      .refine(isValidIsoDateOnly, "Ngày tối thiểu phải theo định dạng YYYY-MM-DD.")
      .optional(),
    maxDate: z
      .string()
      .trim()
      .refine(isValidIsoDateOnly, "Ngày tối đa phải theo định dạng YYYY-MM-DD.")
      .optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.minDate && val.maxDate && val.minDate > val.maxDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxDate"],
        message: "Ngày tối đa phải sau hoặc bằng ngày tối thiểu.",
      });
    }
  })
  .optional()
  .transform((val) =>
    val && (val.minDate !== undefined || val.maxDate !== undefined)
      ? val
      : undefined,
  );

const checkboxValidationSchema = z
  .object({
    minSelected: z
      .number()
      .int("Số lựa chọn tối thiểu phải là số nguyên.")
      .min(0, "Số lựa chọn tối thiểu phải >= 0.")
      .max(MAX_OPTIONS_PER_FIELD)
      .optional(),
    maxSelected: z
      .number()
      .int("Số lựa chọn tối đa phải là số nguyên.")
      .min(1, "Số lựa chọn tối đa phải >= 1.")
      .max(MAX_OPTIONS_PER_FIELD)
      .optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (
      val.minSelected !== undefined &&
      val.maxSelected !== undefined &&
      val.minSelected > val.maxSelected
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxSelected"],
        message: "Số lựa chọn tối đa phải >= số lựa chọn tối thiểu.",
      });
    }
  })
  .optional()
  .transform((val) =>
    val && (val.minSelected !== undefined || val.maxSelected !== undefined)
      ? val
      : undefined,
  );

const optionalRichTextDescription = z
  .string()
  .trim()
  .max(
    MAX_FIELD_DESCRIPTION_LENGTH,
    `Mô tả hướng dẫn không được vượt quá ${MAX_FIELD_DESCRIPTION_LENGTH} ký tự.`,
  )
  .refine(
    (value) => !DATA_URI_PATTERN.test(value),
    "Mô tả hướng dẫn không được chứa dữ liệu ảnh base64 — vui lòng chèn link ảnh (http/https).",
  )
  .optional()
  .transform((value) => {
    if (!value) return undefined;
    const sanitized = sanitizeRichTextHtml(value);
    return sanitized.length > 0 ? sanitized : undefined;
  });

const baseFieldShape = {
  id: stableIdSchema,
  label: safeText(MAX_FIELD_LABEL_LENGTH, "Tiêu đề câu hỏi").refine(
    (value) => value.length > 0,
    "Tiêu đề câu hỏi không được để trống.",
  ),
  description: optionalRichTextDescription,
  placeholder: optionalSafeText(MAX_FIELD_PLACEHOLDER_LENGTH, "Placeholder"),
  required: z.boolean(),
  isSystem: z.boolean(),
  order: z
    .number()
    .int("Thứ tự câu hỏi phải là số nguyên.")
    .min(0, "Thứ tự câu hỏi không được âm.")
    .max(1000, "Thứ tự câu hỏi không hợp lệ."),
};

const shortTextFieldSchema = z
  .object({
    ...baseFieldShape,
    type: z.literal("text"),
    validation: textValidationSchema,
  })
  .strict();

const longTextFieldSchema = z
  .object({
    ...baseFieldShape,
    type: z.literal("textarea"),
    validation: textValidationSchema,
  })
  .strict();

const emailFieldSchema = z
  .object({
    ...baseFieldShape,
    type: z.literal("email"),
  })
  .strict();

const phoneFieldSchema = z
  .object({
    ...baseFieldShape,
    type: z.literal("phone"),
    validation: textValidationSchema,
  })
  .strict();

const numberFieldSchema = z
  .object({
    ...baseFieldShape,
    type: z.literal("number"),
    validation: numberValidationSchema,
  })
  .strict();

const radioFieldSchema = z
  .object({
    ...baseFieldShape,
    type: z.literal("radio"),
    options: optionsListSchema,
  })
  .strict();

const selectFieldSchema = z
  .object({
    ...baseFieldShape,
    type: z.literal("select"),
    options: optionsListSchema,
  })
  .strict();

const checkboxFieldSchema = z
  .object({
    ...baseFieldShape,
    type: z.literal("checkbox"),
    options: optionsListSchema,
    validation: checkboxValidationSchema,
  })
  .strict();

const dateFieldSchema = z
  .object({
    ...baseFieldShape,
    type: z.literal("date"),
    validation: dateValidationSchema,
  })
  .strict();

// Zod v3 discriminatedUnion requires plain ZodObject branches; cross-field
// checkbox bounds are enforced in formFieldSchema.superRefine below.
const rawFormFieldSchema = z.discriminatedUnion("type", [
  shortTextFieldSchema,
  longTextFieldSchema,
  emailFieldSchema,
  phoneFieldSchema,
  numberFieldSchema,
  radioFieldSchema,
  selectFieldSchema,
  checkboxFieldSchema,
  dateFieldSchema,
]);

export const formFieldSchema = rawFormFieldSchema.superRefine((field, ctx) => {
  if (field.type === "checkbox" && field.validation) {
    if (
      field.validation.minSelected !== undefined &&
      field.validation.minSelected > field.options.length
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["validation", "minSelected"],
        message: "Số lựa chọn tối thiểu không được vượt quá tổng số phương án.",
      });
    }
    if (
      field.validation.maxSelected !== undefined &&
      field.validation.maxSelected > field.options.length
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["validation", "maxSelected"],
        message: "Số lựa chọn tối đa không được vượt quá tổng số phương án.",
      });
    }
  }
});

export const formSchemaValidator = z
  .object({
    version: z.literal(FORM_SCHEMA_VERSION),
    fields: z
      .array(formFieldSchema)
      .min(2, "Form phải bao gồm đủ 2 trường hệ thống (Họ và tên, Email).")
      .max(
        MAX_CUSTOM_FIELDS + 2,
        `Form chỉ hỗ trợ tối đa ${MAX_CUSTOM_FIELDS} câu hỏi tùy chỉnh.`,
      ),
  })
  .strict()
  .superRefine((schema, ctx) => {
    const seenIds = new Set<string>();
    let foundFullName = false;
    let foundEmail = false;
    let customCount = 0;

    schema.fields.forEach((field, index) => {
      if (seenIds.has(field.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fields", index, "id"],
          message: `Trùng field ID "${field.id}".`,
        });
      }
      seenIds.add(field.id);

      if (field.id === SYSTEM_FIELD_IDS.FULL_NAME) {
        foundFullName = true;
        if (!field.isSystem) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["fields", index, "isSystem"],
            message: "Trường Họ và tên phải là trường hệ thống (isSystem = true).",
          });
        }
        if (field.type !== "text") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["fields", index, "type"],
            message: "Không thể đổi loại câu hỏi của trường Họ và tên.",
          });
        }
        if (!field.required) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["fields", index, "required"],
            message: "Trường Họ và tên luôn bắt buộc.",
          });
        }
      } else if (field.id === SYSTEM_FIELD_IDS.EMAIL) {
        foundEmail = true;
        if (!field.isSystem) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["fields", index, "isSystem"],
            message: "Trường Email phải là trường hệ thống (isSystem = true).",
          });
        }
        if (field.type !== "email") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["fields", index, "type"],
            message: "Không thể đổi loại câu hỏi của trường Email.",
          });
        }
        if (!field.required) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["fields", index, "required"],
            message: "Trường Email luôn bắt buộc.",
          });
        }
      } else {
        customCount += 1;
        if (field.isSystem) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["fields", index, "isSystem"],
            message: "Chỉ có 2 trường hệ thống được phép (full_name và email).",
          });
        }
      }
    });

    if (!foundFullName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fields"],
        message: "Không thể xóa trường hệ thống bắt buộc: Họ và tên (full_name).",
      });
    }

    if (!foundEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fields"],
        message: "Không thể xóa trường hệ thống bắt buộc: Email (email).",
      });
    }

    if (customCount > MAX_CUSTOM_FIELDS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fields"],
        message: `Chỉ cho phép tối đa ${MAX_CUSTOM_FIELDS} câu hỏi tùy chỉnh.`,
      });
    }
  })
  .transform((schema): FormSchema => ({
    version: schema.version,
    fields: sortAndReindexFields(schema.fields as FormField[]),
  }));

export const updateEventFormPayloadSchema = z
  .object({
    formSchema: formSchemaValidator,
    expectedRevision: z
      .string()
      .datetime({ message: "Phiên bản form không hợp lệ." })
      .optional(),
  })
  .strict();

/**
 * Validates any stored JSONB `events.form_schema` before publishing an event or
 * opening registration. Accepts canonical Phase 5 schemas and safely normalizes
 * legacy Phase 4 array schemas without dropping existing fields.
 */
export function isValidPublishableFormSchema(raw: unknown): boolean {
  const normalized = normalizeStoredFormSchema(raw);
  if (!normalized) {
    return false;
  }
  return formSchemaValidator.safeParse(normalized).success;
}

export type FormAnswerValue = string | string[] | number | undefined;
export type DynamicFormValues = Record<string, FormAnswerValue>;
export type ValidatedDynamicAnswer = string | string[] | number;

export interface ValidatedFormSubmission {
  fullName: string;
  email: string;
  normalizedEmail: string;
  answers: Record<string, ValidatedDynamicAnswer>;
}

export type FormAnswersValidationResult =
  | {
      success: true;
      data: ValidatedFormSubmission;
    }
  | {
      success: false;
      fieldErrors: Record<string, string>;
      message: string;
    };

const emailValueSchema = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .email();

function toTrimmedString(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return "";
}

/**
 * Reusable answer validator shared by:
 * - Phase 5 Admin Form Preview (interactive validation testing)
 * - Phase 6 Public Registration API & Runner Form
 *
 * Guarantees:
 * - Rejects unknown keys not declared in `schema.fields`.
 * - Separates system fields (`fullName`, `email`, `normalizedEmail`) from `answers`
 *   so system fields are NEVER duplicated in `registrations.answers`.
 * - Preserves `phone` values as strings so leading zeros (e.g. `0901234567`) are never lost.
 */
export function validateFormAnswers(
  schema: FormSchema,
  rawValues: Record<string, unknown>,
): FormAnswersValidationResult {
  const fieldMap = new Map<string, FormField>();
  for (const field of schema.fields) {
    fieldMap.set(field.id, field);
  }

  const fieldErrors: Record<string, string> = {};

  // Reject any unknown keys not belonging to this event's form schema
  for (const key of Object.keys(rawValues)) {
    if (!fieldMap.has(key)) {
      fieldErrors[key] = "Trường dữ liệu không thuộc cấu hình form của sự kiện.";
    }
  }

  let fullName = "";
  let email = "";
  const answers: Record<string, ValidatedDynamicAnswer> = {};

  for (const field of schema.fields) {
    const raw = rawValues[field.id];

    // System fields: full_name & email
    if (field.id === SYSTEM_FIELD_IDS.FULL_NAME) {
      const value = toTrimmedString(raw);
      if (!value) {
        fieldErrors[field.id] = "Vui lòng nhập họ và tên.";
        continue;
      }
      if (value.length > 150) {
        fieldErrors[field.id] = "Họ và tên không được vượt quá 150 ký tự.";
        continue;
      }
      if (field.type === "text" && field.validation) {
        if (
          field.validation.minLength !== undefined &&
          value.length < field.validation.minLength
        ) {
          fieldErrors[field.id] =
            `Vui lòng nhập tối thiểu ${field.validation.minLength} ký tự.`;
          continue;
        }
        if (
          field.validation.maxLength !== undefined &&
          value.length > field.validation.maxLength
        ) {
          fieldErrors[field.id] =
            `Không được vượt quá ${field.validation.maxLength} ký tự.`;
          continue;
        }
      }
      fullName = value;
      continue;
    }

    if (field.id === SYSTEM_FIELD_IDS.EMAIL) {
      const value = toTrimmedString(raw);
      if (!value) {
        fieldErrors[field.id] = "Vui lòng nhập email.";
        continue;
      }
      if (!emailValueSchema.safeParse(value).success) {
        fieldErrors[field.id] = "Địa chỉ email không hợp lệ.";
        continue;
      }
      email = value;
      continue;
    }

    // Custom fields (stored in registrations.answers keyed by stable field.id)
    if (isSystemFieldId(field.id)) {
      continue;
    }

    switch (field.type) {
      case "text":
      case "textarea": {
        const value = toTrimmedString(raw);
        if (!value) {
          if (field.required) {
            fieldErrors[field.id] = "Vui lòng điền câu hỏi này.";
          }
          break;
        }
        if (DATA_URI_PATTERN.test(value)) {
          fieldErrors[field.id] = "Nội dung không hợp lệ.";
          break;
        }
        const maxFallback = field.type === "textarea" ? 2000 : 500;
        if (
          field.validation?.minLength !== undefined &&
          value.length < field.validation.minLength
        ) {
          fieldErrors[field.id] =
            `Vui lòng nhập tối thiểu ${field.validation.minLength} ký tự.`;
          break;
        }
        const maxLimit = field.validation?.maxLength ?? maxFallback;
        if (value.length > maxLimit) {
          fieldErrors[field.id] = `Không được vượt quá ${maxLimit} ký tự.`;
          break;
        }
        answers[field.id] = value;
        break;
      }

      case "email": {
        const value = toTrimmedString(raw);
        if (!value) {
          if (field.required) {
            fieldErrors[field.id] = "Vui lòng nhập email.";
          }
          break;
        }
        if (!emailValueSchema.safeParse(value).success) {
          fieldErrors[field.id] = "Địa chỉ email không hợp lệ.";
          break;
        }
        answers[field.id] = value.toLowerCase();
        break;
      }

      case "phone": {
        // Strictly keep phone as string to preserve leading zero (e.g. "0901234567")
        if (raw !== undefined && raw !== null && typeof raw !== "string") {
          fieldErrors[field.id] = "Số điện thoại phải ở định dạng chuỗi ký tự.";
          break;
        }
        const value = typeof raw === "string" ? raw.trim() : "";
        if (!value) {
          if (field.required) {
            fieldErrors[field.id] = "Vui lòng nhập số điện thoại.";
          }
          break;
        }
        if (!PHONE_REGEX.test(value)) {
          fieldErrors[field.id] =
            "Số điện thoại không hợp lệ (8–20 ký tự số, có thể gồm +, -, khoảng trắng).";
          break;
        }
        if (
          field.validation?.minLength !== undefined &&
          value.length < field.validation.minLength
        ) {
          fieldErrors[field.id] =
            `Số điện thoại cần tối thiểu ${field.validation.minLength} ký tự.`;
          break;
        }
        if (
          field.validation?.maxLength !== undefined &&
          value.length > field.validation.maxLength
        ) {
          fieldErrors[field.id] =
            `Số điện thoại không được vượt quá ${field.validation.maxLength} ký tự.`;
          break;
        }
        answers[field.id] = value;
        break;
      }

      case "number": {
        if (raw === undefined || raw === null || raw === "") {
          if (field.required) {
            fieldErrors[field.id] = "Vui lòng nhập giá trị số.";
          }
          break;
        }
        const num =
          typeof raw === "number"
            ? raw
            : typeof raw === "string"
              ? Number(raw.trim())
              : Number.NaN;
        if (!Number.isFinite(num)) {
          fieldErrors[field.id] = "Vui lòng nhập một số hợp lệ.";
          break;
        }
        if (field.validation?.min !== undefined && num < field.validation.min) {
          fieldErrors[field.id] =
            `Giá trị phải lớn hơn hoặc bằng ${field.validation.min}.`;
          break;
        }
        if (field.validation?.max !== undefined && num > field.validation.max) {
          fieldErrors[field.id] =
            `Giá trị không được vượt quá ${field.validation.max}.`;
          break;
        }
        answers[field.id] = num;
        break;
      }

      case "date": {
        const value = toTrimmedString(raw);
        if (!value) {
          if (field.required) {
            fieldErrors[field.id] = "Vui lòng chọn ngày.";
          }
          break;
        }
        if (!isValidIsoDateOnly(value)) {
          fieldErrors[field.id] = "Ngày không hợp lệ (định dạng YYYY-MM-DD).";
          break;
        }
        if (
          field.validation?.minDate !== undefined &&
          value < field.validation.minDate
        ) {
          fieldErrors[field.id] =
            `Ngày phải từ ${field.validation.minDate} trở đi.`;
          break;
        }
        if (
          field.validation?.maxDate !== undefined &&
          value > field.validation.maxDate
        ) {
          fieldErrors[field.id] =
            `Ngày không được sau ${field.validation.maxDate}.`;
          break;
        }
        answers[field.id] = value;
        break;
      }

      case "radio":
      case "select": {
        const value = toTrimmedString(raw);
        if (!value) {
          if (field.required) {
            fieldErrors[field.id] = "Vui lòng chọn một phương án.";
          }
          break;
        }
        const validOptionIds = new Set(field.options.map((opt) => opt.id));
        if (!validOptionIds.has(value)) {
          fieldErrors[field.id] = "Phương án đã chọn không hợp lệ.";
          break;
        }
        answers[field.id] = value;
        break;
      }

      case "checkbox": {
        if (raw === undefined || raw === null) {
          if (field.required) {
            fieldErrors[field.id] = "Vui lòng chọn ít nhất một phương án.";
          }
          break;
        }
        if (!Array.isArray(raw)) {
          fieldErrors[field.id] = "Dữ liệu lựa chọn nhiều không hợp lệ.";
          break;
        }
        const validOptionIds = new Set(field.options.map((opt) => opt.id));
        const uniqueSelected: string[] = [];
        let hasInvalidOption = false;

        for (const item of raw) {
          if (typeof item !== "string" || !validOptionIds.has(item)) {
            hasInvalidOption = true;
            break;
          }
          if (!uniqueSelected.includes(item)) {
            uniqueSelected.push(item);
          }
        }

        if (hasInvalidOption) {
          fieldErrors[field.id] = "Có lựa chọn không thuộc danh sách hợp lệ.";
          break;
        }

        if (uniqueSelected.length === 0) {
          if (field.required) {
            fieldErrors[field.id] = "Vui lòng chọn ít nhất một phương án.";
          }
          break;
        }

        if (
          field.validation?.minSelected !== undefined &&
          uniqueSelected.length < field.validation.minSelected
        ) {
          fieldErrors[field.id] =
            `Vui lòng chọn ít nhất ${field.validation.minSelected} phương án.`;
          break;
        }

        if (
          field.validation?.maxSelected !== undefined &&
          uniqueSelected.length > field.validation.maxSelected
        ) {
          fieldErrors[field.id] =
            `Chỉ được chọn tối đa ${field.validation.maxSelected} phương án.`;
          break;
        }

        answers[field.id] = uniqueSelected;
        break;
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      fieldErrors,
      message: "Vui lòng kiểm tra lại các trường chưa hợp lệ.",
    };
  }

  return {
    success: true,
    data: {
      fullName,
      email,
      normalizedEmail: email.trim().toLowerCase(),
      answers,
    },
  };
}
