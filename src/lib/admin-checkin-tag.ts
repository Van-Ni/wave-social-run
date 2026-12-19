import {
  isChoiceFormField,
  type ChoiceFormField,
  type FormField,
} from "@/lib/form-schema";

export const DEFAULT_SANTA_TAG_LABEL = "Quà Santa";
export const MAX_CHECKIN_TAG_LABEL_LENGTH = 40;

export interface CheckInHighlightTagConfig {
  fieldId: string;
  optionIds: string[];
  label: string;
  isAutoDetected: boolean;
}

export type StoredCheckInHighlightTagPreference =
  | { mode: "disabled" }
  | {
      mode: "custom";
      fieldId: string;
      optionIds: string[];
      label: string;
    };

export function getCheckInTagStorageKey(eventId: string): string {
  return `wave-hub:admin-checkin-highlight-tag:v1:${eventId}`;
}

export function normalizeCheckInTagText(value: string): string {
  return value
    .replace(/[đĐ]/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const SANTA_NORMALIZED_PATTERNS: readonly RegExp[] = [
  /santa/,
  /\btrao doi qua\b/,
  /\bdoi qua\b/,
  /\btang qua\b/,
  /\bnhan qua\b/,
  /\bmang qua\b/,
  /\bchuan bi qua\b/,
  /\bhop qua\b/,
  /\bphan qua\b/,
  /\bqua giang sinh\b/,
  /\bqua noel\b/,
  /\bgift exchange\b/,
  /\bchristmas gift\b/,
  /\bxmas gift\b/,
  /\bsecret gift\b/,
  /\bgift\b/,
];

// Matches accented Vietnamese "quà" only (avoids false positives on "qua" = "via/through")
const ACCENTED_VIETNAMESE_GIFT_REGEX =
  /(?:^|[^\p{L}\p{N}])quà(?:$|[^\p{L}\p{N}])/iu;

const ACCENTED_VIETNAMESE_YES_REGEX =
  /(?:^|[^\p{L}\p{N}])có(?:$|[^\p{L}\p{N}])/iu;

const NEGATIVE_OPTION_PATTERNS: readonly RegExp[] = [
  /^(khong|ko|k\b|no\b|nope|chua|bo qua|pass\b|skip\b|false\b|none\b|chi chay)/,
  /\b(khong tham gia|khong dang ky|khong muon|khong mang|khong nhan|khong doi|khong co|khong can|ko tham gia|chua tham gia|chi chay|only run|run only|not joining|not participating|no thanks|do not|don't|dont|maybe next time|dip khac|lan sau)\b/,
];

const POSITIVE_OPTION_PATTERNS: readonly RegExp[] = [
  /^(co\b|yes\b|yep\b|yeah\b|ok\b|okay\b|sure\b|true\b|tham gia|dang ky|san sang|dong y|chac chan|minh tham gia|toi tham gia|i'm in|im in|join|count me in)/,
  /\b(co tham gia|co dang ky|co mang|co nhan|co doi|muon tham gia|dong y tham gia|se tham gia|yes|join|participat|bringing a gift|exchange)\b/,
];

export function isSantaGiftText(value: string): boolean {
  if (!value.trim()) return false;
  if (ACCENTED_VIETNAMESE_GIFT_REGEX.test(value)) {
    return true;
  }
  const normalized = normalizeCheckInTagText(value);
  return SANTA_NORMALIZED_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function isNegativeOptionLabel(label: string): boolean {
  const normalized = normalizeCheckInTagText(label);
  if (!normalized) return false;
  return NEGATIVE_OPTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function isPositiveOptionLabel(label: string): boolean {
  if (isNegativeOptionLabel(label)) return false;
  if (ACCENTED_VIETNAMESE_YES_REGEX.test(label)) {
    return true;
  }
  const normalized = normalizeCheckInTagText(label);
  if (!normalized) return false;
  return POSITIVE_OPTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function getCheckInChoiceFields(
  customFields: readonly FormField[],
): ChoiceFormField[] {
  return customFields.filter(
    (field): field is ChoiceFormField =>
      !field.isSystem && isChoiceFormField(field) && field.options.length > 0,
  );
}

/**
 * Computes a clean short display label for a check-in tag given a choice field
 * and its selected option IDs.
 */
export function getDefaultCheckInTagLabel(
  field: ChoiceFormField,
  optionIds: readonly string[],
): string {
  const selectedOptions = field.options.filter((opt) =>
    optionIds.includes(opt.id),
  );

  if (
    isSantaGiftText(field.label) ||
    selectedOptions.some((opt) => isSantaGiftText(opt.label))
  ) {
    return DEFAULT_SANTA_TAG_LABEL;
  }

  if (selectedOptions.length === 1) {
    const raw = selectedOptions[0]!.label.trim();
    return raw.slice(0, MAX_CHECKIN_TAG_LABEL_LENGTH) || field.label.slice(0, MAX_CHECKIN_TAG_LABEL_LENGTH);
  }

  return field.label.trim().slice(0, MAX_CHECKIN_TAG_LABEL_LENGTH) || "Tag nổi bật";
}

/**
 * Auto-detects a Santa / gift exchange choice field & positive option(s) from an
 * event's dynamic form schema without hardcoding any event-specific IDs.
 */
export function detectDefaultCheckInTag(
  customFields: readonly FormField[],
): CheckInHighlightTagConfig | null {
  const choiceFields = getCheckInChoiceFields(customFields);

  // Pass 1: Field label directly mentions Santa / gift exchange
  for (const field of choiceFields) {
    if (!isSantaGiftText(field.label)) {
      continue;
    }

    if (field.options.length === 1) {
      const onlyOption = field.options[0]!;
      if (!isNegativeOptionLabel(onlyOption.label)) {
        return {
          fieldId: field.id,
          optionIds: [onlyOption.id],
          label: DEFAULT_SANTA_TAG_LABEL,
          isAutoDetected: true,
        };
      }
      continue;
    }

    const positiveOptions = field.options.filter((opt) =>
      isPositiveOptionLabel(opt.label),
    );
    if (positiveOptions.length > 0) {
      return {
        fieldId: field.id,
        optionIds: positiveOptions.map((opt) => opt.id),
        label: DEFAULT_SANTA_TAG_LABEL,
        isAutoDetected: true,
      };
    }

    const nonNegativeOptions = field.options.filter(
      (opt) => !isNegativeOptionLabel(opt.label),
    );
    if (
      nonNegativeOptions.length > 0 &&
      nonNegativeOptions.length < field.options.length
    ) {
      return {
        fieldId: field.id,
        optionIds: nonNegativeOptions.map((opt) => opt.id),
        label: DEFAULT_SANTA_TAG_LABEL,
        isAutoDetected: true,
      };
    }
  }

  // Pass 2: A multi-activity field (e.g. checkbox) has specific Santa / gift option(s)
  for (const field of choiceFields) {
    const santaOptions = field.options.filter(
      (opt) => isSantaGiftText(opt.label) && !isNegativeOptionLabel(opt.label),
    );
    if (santaOptions.length > 0) {
      return {
        fieldId: field.id,
        optionIds: santaOptions.map((opt) => opt.id),
        label: DEFAULT_SANTA_TAG_LABEL,
        isAutoDetected: true,
      };
    }
  }

  return null;
}

/**
 * Resolves a persisted per-event preference against the event's current form
 * schema, safely ignoring stale/deleted field or option IDs.
 */
export function resolveCheckInTagConfig(
  storedPreference: unknown,
  customFields: readonly FormField[],
): CheckInHighlightTagConfig | null {
  const autoDetected = detectDefaultCheckInTag(customFields);

  if (
    !storedPreference ||
    typeof storedPreference !== "object" ||
    Array.isArray(storedPreference)
  ) {
    return autoDetected;
  }

  const record = storedPreference as Record<string, unknown>;
  if (record.mode === "disabled") {
    return null;
  }

  if (record.mode !== "custom" || typeof record.fieldId !== "string") {
    return autoDetected;
  }

  const choiceFields = getCheckInChoiceFields(customFields);
  const matchedField = choiceFields.find(
    (field) => field.id === record.fieldId,
  );
  if (!matchedField) {
    return autoDetected;
  }

  const validOptionIdSet = new Set(matchedField.options.map((opt) => opt.id));
  const rawOptionIds = Array.isArray(record.optionIds)
    ? record.optionIds
    : typeof record.optionId === "string"
      ? [record.optionId]
      : [];

  const sanitizedOptionIds: string[] = [];
  const seen = new Set<string>();
  for (const entry of rawOptionIds) {
    if (
      typeof entry === "string" &&
      validOptionIdSet.has(entry) &&
      !seen.has(entry)
    ) {
      seen.add(entry);
      sanitizedOptionIds.push(entry);
    }
  }

  if (sanitizedOptionIds.length === 0) {
    return autoDetected;
  }

  const rawLabel =
    typeof record.label === "string"
      ? record.label.trim().slice(0, MAX_CHECKIN_TAG_LABEL_LENGTH)
      : "";

  return {
    fieldId: matchedField.id,
    optionIds: sanitizedOptionIds,
    label:
      rawLabel || getDefaultCheckInTagLabel(matchedField, sanitizedOptionIds),
    isAutoDetected: false,
  };
}

/**
 * Checks whether a registration's JSONB `answers` satisfy the active check-in
 * highlight tag configuration.
 */
export function doesRegistrationMatchCheckInTag(
  answers: Record<string, unknown>,
  field: ChoiceFormField,
  config: Pick<CheckInHighlightTagConfig, "fieldId" | "optionIds">,
): boolean {
  if (field.id !== config.fieldId || config.optionIds.length === 0) {
    return false;
  }

  const rawValue = answers[field.id];
  if (field.type === "checkbox") {
    if (!Array.isArray(rawValue)) return false;
    return rawValue.some(
      (item) => typeof item === "string" && config.optionIds.includes(item),
    );
  }

  return typeof rawValue === "string" && config.optionIds.includes(rawValue);
}

export function isSameCheckInTagConfig(
  a: CheckInHighlightTagConfig | null,
  b: CheckInHighlightTagConfig | null,
): boolean {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  if (a.fieldId !== b.fieldId || a.label.trim() !== b.label.trim()) {
    return false;
  }
  if (a.optionIds.length !== b.optionIds.length) {
    return false;
  }
  const setB = new Set(b.optionIds);
  return a.optionIds.every((id) => setB.has(id));
}

