export type DynamicFieldType =
  | "short_text"
  | "long_text"
  | "email"
  | "phone"
  | "number"
  | "radio"
  | "dropdown"
  | "checkbox"
  | "date";

export interface DynamicFieldOption {
  id: string;
  label: string;
}

export interface DynamicFieldValidation {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
}

export interface DynamicFormField {
  id: string;
  label: string;
  type: DynamicFieldType;
  placeholder?: string;
  description?: string;
  required: boolean;
  order: number;
  options?: DynamicFieldOption[];
  validation?: DynamicFieldValidation;
}

export type EventFormSchema = DynamicFormField[];

export type RegistrationAnswerValue = string | number | string[] | null;

export type RegistrationAnswers = Record<string, RegistrationAnswerValue>;

