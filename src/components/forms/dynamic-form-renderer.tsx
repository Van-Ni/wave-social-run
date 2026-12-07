"use client";

import type { FormEvent, ReactNode } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { RichTextContent } from "@/components/forms/rich-text-content";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  SYSTEM_FIELD_IDS,
  sortAndReindexFields,
  type FormField,
  type FormSchema,
} from "@/lib/form-schema";
import { cn } from "@/lib/utils";
import type {
  DynamicFormValues,
  FormAnswerValue,
} from "@/lib/validations/form.schema";

export interface DynamicFormRendererProps {
  schema: FormSchema;
  values: DynamicFormValues;
  errors?: Record<string, string>;
  disabled?: boolean;
  onChange: (fieldId: string, value: FormAnswerValue) => void;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  submitLabel?: string;
  submitting?: boolean;
  showSubmitButton?: boolean;
  footerSlot?: ReactNode;
  idPrefix?: string;
  className?: string;
}

function getStringValue(value: FormAnswerValue): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function getStringArrayValue(value: FormAnswerValue): string[] {
  return Array.isArray(value) ? value : [];
}

interface FieldControlProps {
  field: FormField;
  controlId: string;
  describedBy?: string;
  value: FormAnswerValue;
  hasError: boolean;
  disabled: boolean;
  onChange: (value: FormAnswerValue) => void;
}

function DynamicFieldControl({
  field,
  controlId,
  describedBy,
  value,
  hasError,
  disabled,
  onChange,
}: FieldControlProps) {
  switch (field.type) {
    case "text":
      return (
        <Input
          id={controlId}
          name={field.id}
          type="text"
          autoComplete={
            field.id === SYSTEM_FIELD_IDS.FULL_NAME ? "name" : undefined
          }
          placeholder={field.placeholder || undefined}
          minLength={field.validation?.minLength}
          maxLength={field.validation?.maxLength}
          value={getStringValue(value)}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 bg-background text-base sm:text-sm"
        />
      );

    case "textarea":
      return (
        <Textarea
          id={controlId}
          name={field.id}
          rows={3}
          placeholder={field.placeholder || undefined}
          minLength={field.validation?.minLength}
          maxLength={field.validation?.maxLength}
          value={getStringValue(value)}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-24 bg-background text-base sm:text-sm"
        />
      );

    case "email":
      return (
        <Input
          id={controlId}
          name={field.id}
          type="email"
          inputMode="email"
          autoComplete={
            field.id === SYSTEM_FIELD_IDS.EMAIL ? "email" : undefined
          }
          placeholder={field.placeholder || "runner@example.com"}
          value={getStringValue(value)}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 bg-background text-base sm:text-sm"
        />
      );

    case "phone":
      return (
        <Input
          id={controlId}
          name={field.id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder={field.placeholder || "0901234567"}
          minLength={field.validation?.minLength}
          maxLength={field.validation?.maxLength}
          value={getStringValue(value)}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className="font-mono-tabular h-11 bg-background text-base sm:text-sm"
        />
      );

    case "number":
      return (
        <Input
          id={controlId}
          name={field.id}
          type="number"
          inputMode="decimal"
          step="any"
          min={field.validation?.min}
          max={field.validation?.max}
          placeholder={field.placeholder || undefined}
          value={getStringValue(value)}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className="font-mono-tabular h-11 bg-background text-base sm:text-sm"
        />
      );

    case "date":
      return (
        <Input
          id={controlId}
          name={field.id}
          type="date"
          min={field.validation?.minDate}
          max={field.validation?.maxDate}
          value={getStringValue(value)}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className="font-mono-tabular h-11 bg-background text-base sm:text-sm"
        />
      );

    case "radio": {
      const selected = getStringValue(value);
      return (
        <RadioGroup
          id={controlId}
          value={selected}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          onValueChange={(nextValue) => onChange(nextValue)}
          className="grid gap-2"
        >
          {field.options.map((option) => {
            const optionInputId = `${controlId}-${option.id}`;
            const isChecked = selected === option.id;
            return (
              <label
                key={option.id}
                htmlFor={optionInputId}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors",
                  isChecked
                    ? "border-primary bg-[var(--wave-tide-soft)] text-foreground"
                    : "border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted/40",
                  disabled && "cursor-not-allowed opacity-60",
                )}
              >
                <RadioGroupItem id={optionInputId} value={option.id} />
                <span className="leading-snug">{option.label}</span>
              </label>
            );
          })}
        </RadioGroup>
      );
    }

    case "select": {
      const selected = getStringValue(value);
      return (
        <Select
          value={selected}
          disabled={disabled}
          onValueChange={(nextValue) => onChange(nextValue)}
        >
          <SelectTrigger
            id={controlId}
            aria-invalid={hasError}
            aria-describedby={describedBy}
            className="h-11 w-full bg-background text-base sm:text-sm"
          >
            <SelectValue
              placeholder={field.placeholder || "Chọn một phương án"}
            />
          </SelectTrigger>
          <SelectContent position="popper">
            {field.options.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    case "checkbox": {
      const selectedList = getStringArrayValue(value);
      return (
        <div
          id={controlId}
          role="group"
          aria-describedby={describedBy}
          className="grid gap-2"
        >
          {field.options.map((option) => {
            const optionInputId = `${controlId}-${option.id}`;
            const isChecked = selectedList.includes(option.id);
            return (
              <label
                key={option.id}
                htmlFor={optionInputId}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors",
                  isChecked
                    ? "border-primary bg-[var(--wave-tide-soft)] text-foreground"
                    : "border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted/40",
                  disabled && "cursor-not-allowed opacity-60",
                )}
              >
                <Checkbox
                  id={optionInputId}
                  checked={isChecked}
                  disabled={disabled}
                  onCheckedChange={(checked) => {
                    if (checked === true) {
                      if (!selectedList.includes(option.id)) {
                        onChange([...selectedList, option.id]);
                      }
                    } else {
                      onChange(selectedList.filter((id) => id !== option.id));
                    }
                  }}
                />
                <span className="leading-snug">{option.label}</span>
              </label>
            );
          })}
        </div>
      );
    }
  }
}

/**
 * Shared dynamic registration form renderer used by BOTH:
 * - Phase 5 Admin Form Preview
 * - Phase 6 Public Runner Registration Form
 */
export function DynamicFormRenderer({
  schema,
  values,
  errors = {},
  disabled = false,
  onChange,
  onSubmit,
  submitLabel = "Đăng ký tham gia",
  submitting = false,
  showSubmitButton = true,
  footerSlot,
  idPrefix = "wave-field",
  className,
}: DynamicFormRendererProps) {
  const orderedFields = sortAndReindexFields(schema.fields);
  const isDisabled = disabled || submitting;

  const content = (
    <div className="space-y-5">
      {orderedFields.map((field) => {
        const controlId = `${idPrefix}-${field.id}`;
        const descriptionId = field.description
          ? `${controlId}-description`
          : undefined;
        const errorMessage = errors[field.id];
        const errorId = errorMessage ? `${controlId}-error` : undefined;
        const describedBy =
          [descriptionId, errorId].filter(Boolean).join(" ") || undefined;
        const isGroupControl =
          field.type === "radio" || field.type === "checkbox";

        return (
          <div key={field.id} className="space-y-2">
            <div className="space-y-1">
              {isGroupControl ? (
                <p className="text-sm font-semibold leading-snug text-foreground">
                  {field.label}
                  {field.required ? (
                    <span
                      className="ml-1 text-destructive"
                      aria-hidden="true"
                    >
                      *
                    </span>
                  ) : (
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                      (Tùy chọn)
                    </span>
                  )}
                </p>
              ) : (
                <Label
                  htmlFor={controlId}
                  className="text-sm font-semibold leading-snug text-foreground"
                >
                  {field.label}
                  {field.required ? (
                    <span
                      className="ml-1 text-destructive"
                      aria-hidden="true"
                    >
                      *
                    </span>
                  ) : (
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                      (Tùy chọn)
                    </span>
                  )}
                </Label>
              )}

              {field.description ? (
                <RichTextContent
                  id={descriptionId}
                  content={field.description}
                  className="text-xs leading-relaxed text-muted-foreground"
                />
              ) : null}
            </div>

            <DynamicFieldControl
              field={field}
              controlId={controlId}
              describedBy={describedBy}
              value={values[field.id]}
              hasError={Boolean(errorMessage)}
              disabled={isDisabled}
              onChange={(nextValue) => onChange(field.id, nextValue)}
            />

            {errorMessage ? (
              <p
                id={errorId}
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {errorMessage}
              </p>
            ) : null}
          </div>
        );
      })}

      {showSubmitButton ? (
        <div className="pt-2">
          <Button
            type="submit"
            size="lg"
            disabled={isDisabled}
            className="h-12 w-full text-sm font-bold"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Đang gửi đăng ký...
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" aria-hidden="true" />
                {submitLabel}
              </>
            )}
          </Button>
        </div>
      ) : null}

      {footerSlot}
    </div>
  );

  if (onSubmit) {
    return (
      <form
        noValidate
        onSubmit={onSubmit}
        className={cn("w-full", className)}
      >
        {content}
      </form>
    );
  }

  return <div className={cn("w-full", className)}>{content}</div>;
}

