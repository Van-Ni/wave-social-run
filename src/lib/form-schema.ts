export const FORM_SCHEMA_VERSION = 1 as const;

export const MAX_CUSTOM_FIELDS = 30;
export const MAX_OPTIONS_PER_FIELD = 30;
export const MAX_FIELD_LABEL_LENGTH = 150;
export const MAX_FIELD_DESCRIPTION_LENGTH = 5000;
export const MAX_FIELD_PLACEHOLDER_LENGTH = 150;
export const MAX_OPTION_LABEL_LENGTH = 120;

export const SYSTEM_FIELD_IDS = {
  FULL_NAME: "full_name",
  EMAIL: "email",
} as const;

export type SystemFieldId =
  (typeof SYSTEM_FIELD_IDS)[keyof typeof SYSTEM_FIELD_IDS];

export const FORM_FIELD_TYPES = [
  "text",
  "textarea",
  "email",
  "phone",
  "number",
  "radio",
  "select",
  "checkbox",
  "date",
] as const;

export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export type ChoiceFieldType = "radio" | "select" | "checkbox";
export type TextLengthFieldType = "text" | "textarea" | "phone";

export interface FormFieldOption {
  id: string;
  label: string;
}

export interface TextValidationRules {
  minLength?: number;
  maxLength?: number;
}

export interface NumberValidationRules {
  min?: number;
  max?: number;
}

export interface DateValidationRules {
  minDate?: string;
  maxDate?: string;
}

export interface CheckboxValidationRules {
  minSelected?: number;
  maxSelected?: number;
}

interface BaseFormField {
  id: string;
  label: string;
  description?: string;
  placeholder?: string;
  required: boolean;
  isSystem: boolean;
  order: number;
}

export interface ShortTextFormField extends BaseFormField {
  type: "text";
  validation?: TextValidationRules;
}

export interface LongTextFormField extends BaseFormField {
  type: "textarea";
  validation?: TextValidationRules;
}

export interface EmailFormField extends BaseFormField {
  type: "email";
}

export interface PhoneFormField extends BaseFormField {
  type: "phone";
  validation?: TextValidationRules;
}

export interface NumberFormField extends BaseFormField {
  type: "number";
  validation?: NumberValidationRules;
}

export interface RadioFormField extends BaseFormField {
  type: "radio";
  options: FormFieldOption[];
}

export interface SelectFormField extends BaseFormField {
  type: "select";
  options: FormFieldOption[];
}

export interface CheckboxFormField extends BaseFormField {
  type: "checkbox";
  options: FormFieldOption[];
  validation?: CheckboxValidationRules;
}

export interface DateFormField extends BaseFormField {
  type: "date";
  validation?: DateValidationRules;
}

export type FormField =
  | ShortTextFormField
  | LongTextFormField
  | EmailFormField
  | PhoneFormField
  | NumberFormField
  | RadioFormField
  | SelectFormField
  | CheckboxFormField
  | DateFormField;

export type ChoiceFormField = RadioFormField | SelectFormField | CheckboxFormField;

export interface FormSchema {
  version: typeof FORM_SCHEMA_VERSION;
  fields: FormField[];
}

export interface FieldTypeMetadata {
  type: FormFieldType;
  label: string;
  shortLabel: string;
  description: string;
  hasOptions: boolean;
  supportsPlaceholder: boolean;
}

export const FIELD_TYPE_META: Record<FormFieldType, FieldTypeMetadata> = {
  text: {
    type: "text",
    label: "Văn bản ngắn (Short Text)",
    shortLabel: "Short Text",
    description: "Một dòng chữ ngắn như tên Instagram, câu lạc bộ...",
    hasOptions: false,
    supportsPlaceholder: true,
  },
  textarea: {
    type: "textarea",
    label: "Văn bản dài (Long Text)",
    shortLabel: "Long Text",
    description: "Đoạn văn nhiều dòng như ghi chú hoặc chia sẻ của runner.",
    hasOptions: false,
    supportsPlaceholder: true,
  },
  email: {
    type: "email",
    label: "Email",
    shortLabel: "Email",
    description: "Địa chỉ email hợp lệ.",
    hasOptions: false,
    supportsPlaceholder: true,
  },
  phone: {
    type: "phone",
    label: "Số điện thoại (Phone)",
    shortLabel: "Phone",
    description: "Lưu dạng chuỗi để luôn giữ nguyên số 0 đầu tiên.",
    hasOptions: false,
    supportsPlaceholder: true,
  },
  number: {
    type: "number",
    label: "Số (Number)",
    shortLabel: "Number",
    description: "Giá trị số nguyên hoặc số thập phân, hỗ trợ min/max.",
    hasOptions: false,
    supportsPlaceholder: true,
  },
  radio: {
    type: "radio",
    label: "Chọn một (Radio)",
    shortLabel: "Single Choice",
    description: "Runner chọn duy nhất 1 phương án hiển thị trực tiếp.",
    hasOptions: true,
    supportsPlaceholder: false,
  },
  select: {
    type: "select",
    label: "Danh sách thả xuống (Dropdown)",
    shortLabel: "Dropdown",
    description: "Runner chọn 1 phương án trong menu thả xuống gọn gàng.",
    hasOptions: true,
    supportsPlaceholder: true,
  },
  checkbox: {
    type: "checkbox",
    label: "Chọn nhiều (Checkbox)",
    shortLabel: "Multiple Choice",
    description: "Runner có thể chọn một hoặc nhiều phương án cùng lúc.",
    hasOptions: true,
    supportsPlaceholder: false,
  },
  date: {
    type: "date",
    label: "Ngày (Date)",
    shortLabel: "Date",
    description: "Chọn ngày theo định dạng chuẩn YYYY-MM-DD.",
    hasOptions: false,
    supportsPlaceholder: false,
  },
};

export function isChoiceFieldType(type: FormFieldType): type is ChoiceFieldType {
  return type === "radio" || type === "select" || type === "checkbox";
}

export function isChoiceFormField(field: FormField): field is ChoiceFormField {
  return isChoiceFieldType(field.type);
}

export function isSystemFieldId(id: string): id is SystemFieldId {
  return id === SYSTEM_FIELD_IDS.FULL_NAME || id === SYSTEM_FIELD_IDS.EMAIL;
}

export function generateStableId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  // Fallback RFC4122-style unique identifier if crypto.randomUUID is unavailable
  const hex = () =>
    Math.floor(Math.random() * 0x10000)
      .toString(16)
      .padStart(4, "0");
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-a${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

export function createDefaultSystemFields(): [ShortTextFormField, EmailFormField] {
  return [
    {
      id: SYSTEM_FIELD_IDS.FULL_NAME,
      label: "Họ và tên",
      type: "text",
      description: "",
      placeholder: "Nguyễn Văn A",
      required: true,
      isSystem: true,
      order: 0,
    },
    {
      id: SYSTEM_FIELD_IDS.EMAIL,
      label: "Email",
      type: "email",
      description: "Dùng để ghi nhận suất tham gia và kiểm tra đăng ký trùng.",
      placeholder: "runner@example.com",
      required: true,
      isSystem: true,
      order: 1,
    },
  ];
}

export function createDefaultFormSchema(): FormSchema {
  return {
    version: FORM_SCHEMA_VERSION,
    fields: createDefaultSystemFields(),
  };
}

export function createOption(label: string): FormFieldOption {
  return {
    id: generateStableId(),
    label,
  };
}

export function createCustomField(
  type: FormFieldType,
  order: number,
  overrides?: Partial<{
    label: string;
    description: string;
    placeholder: string;
    required: boolean;
    options: string[];
  }>,
): FormField {
  const base = {
    id: generateStableId(),
    label: overrides?.label ?? `Câu hỏi ${FIELD_TYPE_META[type].shortLabel}`,
    description: overrides?.description ?? "",
    placeholder: overrides?.placeholder ?? "",
    required: overrides?.required ?? false,
    isSystem: false,
    order,
  };

  switch (type) {
    case "text":
      return { ...base, type: "text" };
    case "textarea":
      return { ...base, type: "textarea" };
    case "email":
      return { ...base, type: "email" };
    case "phone":
      return {
        ...base,
        type: "phone",
        placeholder: overrides?.placeholder ?? "0901234567",
      };
    case "number":
      return { ...base, type: "number" };
    case "date":
      return { ...base, type: "date" };
    case "radio":
      return {
        ...base,
        type: "radio",
        options: (overrides?.options ?? ["Lựa chọn 1", "Lựa chọn 2"]).map(
          createOption,
        ),
      };
    case "select":
      return {
        ...base,
        type: "select",
        placeholder: overrides?.placeholder ?? "Chọn một phương án",
        options: (overrides?.options ?? ["Lựa chọn 1", "Lựa chọn 2"]).map(
          createOption,
        ),
      };
    case "checkbox":
      return {
        ...base,
        type: "checkbox",
        options: (overrides?.options ?? ["Lựa chọn 1", "Lựa chọn 2"]).map(
          createOption,
        ),
      };
  }
}

export function convertFieldType(
  field: FormField,
  nextType: FormFieldType,
): FormField {
  if (field.isSystem || field.type === nextType) {
    return field;
  }

  const preservedBase = {
    id: field.id,
    label: field.label,
    description: field.description ?? "",
    placeholder: FIELD_TYPE_META[nextType].supportsPlaceholder
      ? field.placeholder ?? ""
      : "",
    required: field.required,
    isSystem: false,
    order: field.order,
  };

  const existingOptions = isChoiceFormField(field)
    ? field.options.map((option) => ({ ...option }))
    : [createOption("Lựa chọn 1"), createOption("Lựa chọn 2")];

  switch (nextType) {
    case "text":
      return { ...preservedBase, type: "text" };
    case "textarea":
      return { ...preservedBase, type: "textarea" };
    case "email":
      return { ...preservedBase, type: "email" };
    case "phone":
      return {
        ...preservedBase,
        type: "phone",
        placeholder: preservedBase.placeholder || "0901234567",
      };
    case "number":
      return { ...preservedBase, type: "number" };
    case "date":
      return { ...preservedBase, type: "date" };
    case "radio":
      return { ...preservedBase, type: "radio", options: existingOptions };
    case "select":
      return {
        ...preservedBase,
        type: "select",
        placeholder: preservedBase.placeholder || "Chọn một phương án",
        options: existingOptions,
      };
    case "checkbox":
      return { ...preservedBase, type: "checkbox", options: existingOptions };
  }
}

/**
 * Duplicates a custom field with a fresh stable field ID and fresh option IDs.
 * Never duplicates system fields or runner answers.
 */
export function duplicateCustomField(field: FormField, order: number): FormField {
  if (field.isSystem) {
    throw new Error("System fields cannot be duplicated");
  }

  const duplicatedLabel = `${field.label.slice(0, MAX_FIELD_LABEL_LENGTH - 7)} (Copy)`;
  const base = {
    id: generateStableId(),
    label: duplicatedLabel,
    description: field.description ?? "",
    placeholder: field.placeholder ?? "",
    required: field.required,
    isSystem: false,
    order,
  };

  switch (field.type) {
    case "text":
      return {
        ...base,
        type: "text",
        ...(field.validation ? { validation: { ...field.validation } } : {}),
      };
    case "textarea":
      return {
        ...base,
        type: "textarea",
        ...(field.validation ? { validation: { ...field.validation } } : {}),
      };
    case "email":
      return { ...base, type: "email" };
    case "phone":
      return {
        ...base,
        type: "phone",
        ...(field.validation ? { validation: { ...field.validation } } : {}),
      };
    case "number":
      return {
        ...base,
        type: "number",
        ...(field.validation ? { validation: { ...field.validation } } : {}),
      };
    case "date":
      return {
        ...base,
        type: "date",
        ...(field.validation ? { validation: { ...field.validation } } : {}),
      };
    case "radio":
      return {
        ...base,
        type: "radio",
        options: field.options.map((opt) => createOption(opt.label)),
      };
    case "select":
      return {
        ...base,
        type: "select",
        options: field.options.map((opt) => createOption(opt.label)),
      };
    case "checkbox":
      return {
        ...base,
        type: "checkbox",
        options: field.options.map((opt) => createOption(opt.label)),
        ...(field.validation ? { validation: { ...field.validation } } : {}),
      };
  }
}

export function reindexFields(fields: FormField[]): FormField[] {
  return fields.map((field, index) => ({
    ...field,
    order: index,
  }));
}

export function reorderFields(
  fields: FormField[],
  fromIndex: number,
  toIndex: number,
): FormField[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= fields.length ||
    toIndex >= fields.length
  ) {
    return reindexFields(fields);
  }

  const next = [...fields];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) {
    return reindexFields(fields);
  }
  next.splice(toIndex, 0, moved);
  return reindexFields(next);
}

export function sortAndReindexFields(fields: FormField[]): FormField[] {
  return reindexFields([...fields].sort((a, b) => a.order - b.order));
}

export interface QuickFieldPreset {
  key: string;
  title: string;
  create: (order: number, defaultRequired: boolean) => FormField;
}

/**
 * Convenience presets for admins inside the Form Builder.
 * Nothing here is hardcoded into public registration pages.
 */
export const WAVE_QUICK_FIELD_PRESETS: QuickFieldPreset[] = [
  {
    key: "phone",
    title: "Số điện thoại",
    create: (order, defaultRequired) =>
      createCustomField("phone", order, {
        label: "Số điện thoại",
        placeholder: "0901234567",
        description: "Ban tổ chức liên hệ khi có cập nhật khẩn về buổi chạy.",
        required: defaultRequired,
      }),
  },
  {
    key: "gender",
    title: "Giới tính",
    create: (order, defaultRequired) =>
      createCustomField("radio", order, {
        label: "Giới tính",
        required: defaultRequired,
        options: ["Nam", "Nữ", "Khác"],
      }),
  },
  {
    key: "distance",
    title: "Cự ly chạy",
    create: (order, defaultRequired) =>
      createCustomField("radio", order, {
        label: "Cự ly đăng ký",
        required: defaultRequired,
        options: ["5KM Social Run"],
      }),
  },
  {
    key: "pace",
    title: "Pace trung bình",
    create: (order, defaultRequired) =>
      createCustomField("select", order, {
        label: "Pace trung bình (phút/km)",
        placeholder: "Chọn nhóm pace phù hợp",
        required: defaultRequired,
        options: [
          "Pace 5:00 – 5:30",
          "Pace 5:30 – 6:30",
          "Pace 6:30 – 7:30",
          "Đi bộ / Chạy nhẹ giao lưu",
        ],
      }),
  },
  {
    key: "instagram",
    title: "Instagram",
    create: (order, defaultRequired) =>
      createCustomField("text", order, {
        label: "Instagram handle",
        placeholder: "@your.handle",
        description: "Để WAVE tag bạn trong ảnh recap sau buổi chạy.",
        required: defaultRequired,
      }),
  },
  {
    key: "first_time",
    title: "Lần đầu tham gia WAVE?",
    create: (order, defaultRequired) =>
      createCustomField("radio", order, {
        label: "Đây có phải lần đầu bạn tham gia WAVE Social Run?",
        required: defaultRequired,
        options: ["Có, lần đầu tiên", "Không, mình đã tham gia trước đó"],
      }),
  },
];

const LEGACY_TYPE_MAP: Record<string, FormFieldType> = {
  short_text: "text",
  long_text: "textarea",
  dropdown: "select",
  text: "text",
  textarea: "textarea",
  email: "email",
  phone: "phone",
  number: "number",
  radio: "radio",
  select: "select",
  checkbox: "checkbox",
  date: "date",
};

function normalizeLegacyField(raw: unknown, fallbackOrder: number): FormField | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const rawType = typeof record.type === "string" ? record.type : "";
  const mappedType = LEGACY_TYPE_MAP[rawType];
  const rawId = typeof record.id === "string" ? record.id.trim() : "";
  const rawLabel = typeof record.label === "string" ? record.label.trim() : "";

  if (!mappedType || !rawId || !rawLabel) {
    return null;
  }

  const isSystem =
    rawId === SYSTEM_FIELD_IDS.FULL_NAME || rawId === SYSTEM_FIELD_IDS.EMAIL;

  const base = {
    id: rawId,
    label: rawLabel,
    description:
      typeof record.description === "string" ? record.description.trim() : "",
    placeholder:
      typeof record.placeholder === "string" ? record.placeholder.trim() : "",
    required: isSystem ? true : Boolean(record.required),
    isSystem,
    order:
      typeof record.order === "number" && Number.isInteger(record.order) && record.order >= 0
        ? record.order
        : fallbackOrder,
  };

  if (isSystem) {
    if (rawId === SYSTEM_FIELD_IDS.FULL_NAME) {
      return { ...base, type: "text" };
    }
    return { ...base, type: "email" };
  }

  const rawOptions = Array.isArray(record.options)
    ? record.options
        .map((opt) => {
          if (!opt || typeof opt !== "object" || Array.isArray(opt)) return null;
          const optRecord = opt as Record<string, unknown>;
          const optId =
            typeof optRecord.id === "string" ? optRecord.id.trim() : "";
          const optLabel =
            typeof optRecord.label === "string" ? optRecord.label.trim() : "";
          if (!optId || !optLabel) return null;
          return { id: optId, label: optLabel };
        })
        .filter((opt): opt is FormFieldOption => opt !== null)
    : [];

  const rawValidation =
    record.validation &&
    typeof record.validation === "object" &&
    !Array.isArray(record.validation)
      ? (record.validation as Record<string, unknown>)
      : undefined;

  switch (mappedType) {
    case "text":
    case "textarea":
    case "phone": {
      const validation: TextValidationRules = {};
      if (typeof rawValidation?.minLength === "number") {
        validation.minLength = rawValidation.minLength;
      }
      if (typeof rawValidation?.maxLength === "number") {
        validation.maxLength = rawValidation.maxLength;
      }
      return {
        ...base,
        type: mappedType,
        ...(Object.keys(validation).length > 0 ? { validation } : {}),
      };
    }
    case "email":
      return { ...base, type: "email" };
    case "number": {
      const validation: NumberValidationRules = {};
      if (typeof rawValidation?.min === "number") {
        validation.min = rawValidation.min;
      }
      if (typeof rawValidation?.max === "number") {
        validation.max = rawValidation.max;
      }
      return {
        ...base,
        type: "number",
        ...(Object.keys(validation).length > 0 ? { validation } : {}),
      };
    }
    case "date": {
      const validation: DateValidationRules = {};
      if (typeof rawValidation?.minDate === "string") {
        validation.minDate = rawValidation.minDate;
      }
      if (typeof rawValidation?.maxDate === "string") {
        validation.maxDate = rawValidation.maxDate;
      }
      return {
        ...base,
        type: "date",
        ...(Object.keys(validation).length > 0 ? { validation } : {}),
      };
    }
    case "radio":
    case "select":
      return {
        ...base,
        type: mappedType,
        options: rawOptions,
      };
    case "checkbox": {
      const validation: CheckboxValidationRules = {};
      if (typeof rawValidation?.minSelected === "number") {
        validation.minSelected = rawValidation.minSelected;
      }
      if (typeof rawValidation?.maxSelected === "number") {
        validation.maxSelected = rawValidation.maxSelected;
      }
      return {
        ...base,
        type: "checkbox",
        options: rawOptions,
        ...(Object.keys(validation).length > 0 ? { validation } : {}),
      };
    }
  }
}

/**
 * Safely normalizes stored JSONB `events.form_schema` into the canonical Phase 5
 * `FormSchema` structure. Handles legacy Phase 4 events (`[]` or plain arrays
 * without system fields) without losing any existing custom fields.
 *
 * Returns `null` if the stored JSONB value is structurally corrupted.
 */
export function normalizeStoredFormSchema(raw: unknown): FormSchema | null {
  if (raw === null || raw === undefined) {
    return createDefaultFormSchema();
  }

  // Legacy Phase 4 array format: `[]` or `[customField, ...]`
  if (Array.isArray(raw)) {
    const normalizedFields: FormField[] = [];
    for (let i = 0; i < raw.length; i += 1) {
      const parsed = normalizeLegacyField(raw[i], i + 2);
      if (!parsed) {
        return null;
      }
      normalizedFields.push(parsed);
    }

    const [defaultFullName, defaultEmail] = createDefaultSystemFields();
    const hasFullName = normalizedFields.some(
      (field) => field.id === SYSTEM_FIELD_IDS.FULL_NAME,
    );
    const hasEmail = normalizedFields.some(
      (field) => field.id === SYSTEM_FIELD_IDS.EMAIL,
    );

    const combined: FormField[] = [
      ...(hasFullName ? [] : [defaultFullName]),
      ...(hasEmail ? [] : [defaultEmail]),
      ...normalizedFields,
    ];

    return {
      version: FORM_SCHEMA_VERSION,
      fields: sortAndReindexFields(combined),
    };
  }

  // Canonical Phase 5 object format: `{ version: 1, fields: [...] }`
  if (typeof raw === "object") {
    const record = raw as Record<string, unknown>;
    if (record.version !== FORM_SCHEMA_VERSION || !Array.isArray(record.fields)) {
      return null;
    }

    const normalizedFields: FormField[] = [];
    for (let i = 0; i < record.fields.length; i += 1) {
      const parsed = normalizeLegacyField(record.fields[i], i);
      if (!parsed) {
        return null;
      }
      normalizedFields.push(parsed);
    }

    return {
      version: FORM_SCHEMA_VERSION,
      fields: sortAndReindexFields(normalizedFields),
    };
  }

  return null;
}

export function countCustomFields(raw: unknown): number {
  const normalized = normalizeStoredFormSchema(raw);
  if (!normalized) return 0;
  return normalized.fields.filter((field) => !field.isSystem).length;
}

