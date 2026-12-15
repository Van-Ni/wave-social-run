import type { FormField } from "@/lib/form-schema";

export type SystemColumnKey =
  | "stt"
  | "checkIn"
  | "fullName"
  | "email"
  | "status"
  | "createdAt"
  | "actions";

export interface SystemColumnConfig {
  key: SystemColumnKey;
  label: string;
}

export const SYSTEM_REGISTRATION_COLUMNS: readonly SystemColumnConfig[] = [
  { key: "stt", label: "STT" },
  { key: "checkIn", label: "Check-in" },
  { key: "fullName", label: "Họ và tên" },
  { key: "email", label: "Email" },
  { key: "status", label: "Trạng thái" },
  { key: "createdAt", label: "Thời gian đăng ký" },
  { key: "actions", label: "Thao tác" },
] as const;

export const CUSTOM_COLUMN_PREFIX = "field:";

export function toCustomColumnKey(fieldId: string): string {
  return `${CUSTOM_COLUMN_PREFIX}${fieldId}`;
}

export function getColumnStorageKey(eventId: string): string {
  return `wave-hub:admin-runners-columns:v1:${eventId}`;
}

function normalizeLabel(value: string): string {
  return value
    .replace(/[đĐ]/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function isEmergencyContactLabel(normalizedLabel: string): boolean {
  return (
    normalizedLabel.includes("khan cap") ||
    normalizedLabel.includes("emergency") ||
    normalizedLabel.includes("nguoi than") ||
    normalizedLabel.includes("nguoi lien he")
  );
}

export function isPhoneCustomField(
  field: Pick<FormField, "type" | "label">,
): boolean {
  if (field.type === "phone") {
    return true;
  }
  const normalized = normalizeLabel(field.label);
  return (
    /\bsdt\b/.test(normalized) ||
    normalized.includes("so dien thoai") ||
    normalized.includes("dien thoai") ||
    /\bphone\b/.test(normalized) ||
    /\btelephone\b/.test(normalized)
  );
}

export function findDefaultPhoneFieldId(
  customFields: readonly Pick<FormField, "id" | "type" | "label">[],
): string | null {
  const phoneTypeFields = customFields.filter((f) => f.type === "phone");
  if (phoneTypeFields.length > 0) {
    const primaryPhone = phoneTypeFields.find(
      (f) => !isEmergencyContactLabel(normalizeLabel(f.label)),
    );
    return (primaryPhone ?? phoneTypeFields[0])!.id;
  }

  const labelMatchedFields = customFields.filter((f) => isPhoneCustomField(f));
  if (labelMatchedFields.length > 0) {
    const primaryPhone = labelMatchedFields.find(
      (f) => !isEmergencyContactLabel(normalizeLabel(f.label)),
    );
    return (primaryPhone ?? labelMatchedFields[0])!.id;
  }

  return null;
}

export function getDefaultVisibleColumnKeys(
  customFields: readonly Pick<FormField, "id" | "type" | "label">[],
): string[] {
  const phoneFieldId = findDefaultPhoneFieldId(customFields);
  const keys: string[] = ["stt", "checkIn", "fullName", "email"];
  if (phoneFieldId) {
    keys.push(toCustomColumnKey(phoneFieldId));
  }
  keys.push("status", "createdAt", "actions");
  return keys;
}

export function getAllColumnKeys(
  customFields: readonly Pick<FormField, "id">[],
): string[] {
  return [
    "stt",
    "checkIn",
    "fullName",
    "email",
    ...customFields.map((field) => toCustomColumnKey(field.id)),
    "status",
    "createdAt",
    "actions",
  ];
}

export function sanitizeVisibleColumnKeys(
  rawKeys: unknown,
  customFields: readonly Pick<FormField, "id" | "type" | "label">[],
): string[] {
  const validKeySet = new Set(getAllColumnKeys(customFields));
  if (!Array.isArray(rawKeys)) {
    return getDefaultVisibleColumnKeys(customFields);
  }

  const seen = new Set<string>();
  const sanitized: string[] = [];
  for (const entry of rawKeys) {
    if (
      typeof entry === "string" &&
      validKeySet.has(entry) &&
      !seen.has(entry)
    ) {
      seen.add(entry);
      sanitized.push(entry);
    }
  }

  if (sanitized.length === 0) {
    return getDefaultVisibleColumnKeys(customFields);
  }

  return sanitized;
}

export function isSameColumnSelection(
  a: readonly string[],
  b: readonly string[],
): boolean {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((key) => setB.has(key));
}

