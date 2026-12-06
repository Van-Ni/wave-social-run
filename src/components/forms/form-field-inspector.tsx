"use client";

import { ArrowDown, ArrowUp, Lock, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  FIELD_TYPE_META,
  FORM_FIELD_TYPES,
  MAX_FIELD_DESCRIPTION_LENGTH,
  MAX_FIELD_LABEL_LENGTH,
  MAX_FIELD_PLACEHOLDER_LENGTH,
  MAX_OPTION_LABEL_LENGTH,
  MAX_OPTIONS_PER_FIELD,
  convertFieldType,
  createOption,
  isChoiceFormField,
  type FormField,
  type FormFieldOption,
  type FormFieldType,
} from "@/lib/form-schema";

export interface FieldLockState {
  isExistingSavedField: boolean;
  hasRegistrations: boolean;
  totalRegistrations: number;
  answeredCount: number;
  usedOptionIds: string[];
}

interface FormFieldInspectorProps {
  field: FormField;
  lockState: FieldLockState;
  onChange: (updated: FormField) => void;
}

function parseOptionalInt(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number.parseInt(trimmed, 10);
  return Number.isFinite(num) ? num : undefined;
}

function parseOptionalNumber(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : undefined;
}

export function FormFieldInspector({
  field,
  lockState,
  onChange,
}: FormFieldInspectorProps) {
  const meta = FIELD_TYPE_META[field.type];
  const hasAnswers = lockState.answeredCount > 0;
  const usedOptionSet = new Set(lockState.usedOptionIds);

  const isTypeLocked =
    field.isSystem ||
    (lockState.hasRegistrations && lockState.isExistingSavedField);

  const isLabelLocked = !field.isSystem && hasAnswers;

  const isRequiredLocked =
    field.isSystem ||
    (lockState.hasRegistrations && !lockState.isExistingSavedField) ||
    (lockState.hasRegistrations &&
      !field.required &&
      lockState.answeredCount < lockState.totalRegistrations);

  const requiredLockReason = field.isSystem
    ? "Trường hệ thống luôn bắt buộc nhập."
    : lockState.hasRegistrations && !lockState.isExistingSavedField
      ? "Sự kiện đã có runner đăng ký: câu hỏi mới chỉ có thể để tùy chọn (optional)."
      : lockState.hasRegistrations &&
          !field.required &&
          lockState.answeredCount < lockState.totalRegistrations
        ? "Không thể chuyển thành bắt buộc vì dữ liệu cũ chưa có đủ câu trả lời."
        : null;

  function handleOptionsUpdate(nextOptions: FormFieldOption[]) {
    if (!isChoiceFormField(field)) return;
    onChange({ ...field, options: nextOptions });
  }

  function handleOptionLabelChange(optionId: string, nextLabel: string) {
    if (!isChoiceFormField(field)) return;
    handleOptionsUpdate(
      field.options.map((opt) =>
        opt.id === optionId ? { ...opt, label: nextLabel } : opt,
      ),
    );
  }

  function handleAddOption() {
    if (!isChoiceFormField(field)) return;
    if (field.options.length >= MAX_OPTIONS_PER_FIELD) return;
    handleOptionsUpdate([
      ...field.options,
      createOption(`Lựa chọn ${field.options.length + 1}`),
    ]);
  }

  function handleDeleteOption(optionId: string) {
    if (!isChoiceFormField(field)) return;
    if (field.options.length <= 1 || usedOptionSet.has(optionId)) return;
    handleOptionsUpdate(field.options.filter((opt) => opt.id !== optionId));
  }

  function handleMoveOption(index: number, direction: -1 | 1) {
    if (!isChoiceFormField(field)) return;
    const target = index + direction;
    if (target < 0 || target >= field.options.length) return;
    const copy = [...field.options];
    const currentItem = copy[index];
    const targetItem = copy[target];
    if (!currentItem || !targetItem) return;
    copy[index] = targetItem;
    copy[target] = currentItem;
    handleOptionsUpdate(copy);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h3 className="text-sm font-bold text-foreground">
            Cấu hình câu hỏi
          </h3>
          <p className="font-mono-tabular mt-0.5 text-[11px] text-muted-foreground">
            ID: {field.id}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {field.isSystem ? (
            <Badge variant="default" className="text-[11px]">
              System Field
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-[11px]">
              {meta.shortLabel}
            </Badge>
          )}
          {hasAnswers ? (
            <Badge
              variant="outline"
              className="border-amber-300 bg-amber-50 text-[11px] text-amber-800"
            >
              <Lock className="mr-1 size-3" aria-hidden="true" />
              {lockState.answeredCount} câu trả lời
            </Badge>
          ) : null}
        </div>
      </div>

      {field.isSystem ? (
        <div className="rounded-md border border-primary/20 bg-[var(--wave-tide-soft)] px-3 py-2.5 text-xs text-foreground">
          Trường hệ thống được lưu ở cột riêng của bảng{" "}
          <code className="font-mono-tabular font-semibold">registrations</code>{" "}
          và không nhân bản trong <code className="font-mono-tabular">answers</code>.
          Bạn có thể chỉnh tiêu đề, mô tả, placeholder và thứ tự hiển thị.
        </div>
      ) : null}

      {hasAnswers ? (
        <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Câu hỏi này đã có dữ liệu runner. Tiêu đề, loại câu hỏi và các phương
            án đã được chọn bị khóa để bảo toàn tính chính xác của dữ liệu cũ.
          </p>
        </div>
      ) : null}

      {/* Question label */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`inspector-label-${field.id}`} className="text-xs font-semibold">
            Tiêu đề câu hỏi <span className="text-destructive">*</span>
          </Label>
          {isLabelLocked ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Lock className="size-3" aria-hidden="true" />
              Đã khóa
            </span>
          ) : null}
        </div>
        <Input
          id={`inspector-label-${field.id}`}
          value={field.label}
          maxLength={MAX_FIELD_LABEL_LENGTH}
          disabled={isLabelLocked}
          placeholder="Nhập câu hỏi hiển thị cho runner..."
          onChange={(event) =>
            onChange({ ...field, label: event.target.value })
          }
          aria-invalid={field.label.trim().length === 0}
        />
        {field.label.trim().length === 0 ? (
          <p className="text-xs text-destructive">
            Tiêu đề câu hỏi không được để trống.
          </p>
        ) : null}
      </div>

      {/* Field type */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`inspector-type-${field.id}`} className="text-xs font-semibold">
            Loại câu hỏi
          </Label>
          {isTypeLocked ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Lock className="size-3" aria-hidden="true" />
              Đã khóa
            </span>
          ) : null}
        </div>
        <Select
          value={field.type}
          disabled={isTypeLocked}
          onValueChange={(nextType) =>
            onChange(convertFieldType(field, nextType as FormFieldType))
          }
        >
          <SelectTrigger id={`inspector-type-${field.id}`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {FORM_FIELD_TYPES.map((typeKey) => (
              <SelectItem key={typeKey} value={typeKey}>
                {FIELD_TYPE_META[typeKey].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-[11px] text-muted-foreground">{meta.description}</p>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label
          htmlFor={`inspector-desc-${field.id}`}
          className="text-xs font-semibold"
        >
          Mô tả hướng dẫn (Tùy chọn)
        </Label>
        <Textarea
          id={`inspector-desc-${field.id}`}
          rows={2}
          maxLength={MAX_FIELD_DESCRIPTION_LENGTH}
          value={field.description ?? ""}
          placeholder="Giải thích thêm để runner dễ điền..."
          onChange={(event) =>
            onChange({ ...field, description: event.target.value })
          }
        />
      </div>

      {/* Placeholder */}
      {meta.supportsPlaceholder ? (
        <div className="space-y-1.5">
          <Label
            htmlFor={`inspector-placeholder-${field.id}`}
            className="text-xs font-semibold"
          >
            Placeholder (Tùy chọn)
          </Label>
          <Input
            id={`inspector-placeholder-${field.id}`}
            maxLength={MAX_FIELD_PLACEHOLDER_LENGTH}
            value={field.placeholder ?? ""}
            placeholder="Ví dụ hiển thị mờ bên trong ô nhập..."
            onChange={(event) =>
              onChange({ ...field, placeholder: event.target.value })
            }
          />
        </div>
      ) : null}

      {/* Required checkbox */}
      <div className="rounded-lg border border-border bg-muted/30 p-3">
        <label
          htmlFor={`inspector-required-${field.id}`}
          className="flex cursor-pointer items-start gap-2.5"
        >
          <Checkbox
            id={`inspector-required-${field.id}`}
            checked={field.required}
            disabled={isRequiredLocked}
            onCheckedChange={(checked) =>
              onChange({ ...field, required: checked === true })
            }
            className="mt-0.5"
          />
          <div className="space-y-0.5">
            <span className="block text-xs font-semibold text-foreground">
              Bắt buộc nhập (Required)
            </span>
            <span className="block text-[11px] text-muted-foreground">
              {requiredLockReason ??
                "Runner phải hoàn thành câu hỏi này trước khi gửi đăng ký."}
            </span>
          </div>
        </label>
      </div>

      {/* Choice options editor */}
      {isChoiceFormField(field) ? (
        <div className="space-y-2.5 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-foreground">
                Danh sách lựa chọn ({field.options.length}/{MAX_OPTIONS_PER_FIELD})
              </p>
              <p className="text-[11px] text-muted-foreground">
                Mỗi lựa chọn dùng ID ổn định, không thay đổi khi chỉnh sửa.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={field.options.length >= MAX_OPTIONS_PER_FIELD}
              onClick={handleAddOption}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Thêm
            </Button>
          </div>

          <div className="space-y-2">
            {field.options.map((option, index) => {
              const isOptionUsed = usedOptionSet.has(option.id);
              const isBlank = option.label.trim().length === 0;
              return (
                <div
                  key={option.id}
                  className="flex items-center gap-1.5 rounded-md border border-border bg-background p-1.5"
                >
                  <span className="font-mono-tabular w-5 text-center text-[11px] font-semibold text-muted-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Input
                      value={option.label}
                      maxLength={MAX_OPTION_LABEL_LENGTH}
                      disabled={isOptionUsed}
                      aria-label={`Lựa chọn ${index + 1}`}
                      aria-invalid={isBlank}
                      placeholder="Nhập nội dung lựa chọn..."
                      onChange={(event) =>
                        handleOptionLabelChange(option.id, event.target.value)
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0"
                    disabled={index === 0}
                    aria-label="Di chuyển lựa chọn lên"
                    onClick={() => handleMoveOption(index, -1)}
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0"
                    disabled={index === field.options.length - 1}
                    aria-label="Di chuyển lựa chọn xuống"
                    onClick={() => handleMoveOption(index, 1)}
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0 text-destructive hover:text-destructive"
                    disabled={field.options.length <= 1 || isOptionUsed}
                    title={
                      isOptionUsed
                        ? "Không thể xóa vì đã có runner chọn phương án này"
                        : field.options.length <= 1
                          ? "Phải có ít nhất 1 lựa chọn"
                          : "Xóa lựa chọn"
                    }
                    aria-label="Xóa lựa chọn"
                    onClick={() => handleDeleteOption(option.id)}
                  >
                    {isOptionUsed ? (
                      <Lock className="size-3.5 text-amber-600" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Type-specific validation rules */}
      {field.type === "text" ||
      field.type === "textarea" ||
      field.type === "phone" ? (
        <div className="space-y-2.5 border-t border-border pt-4">
          <p className="text-xs font-semibold text-foreground">
            Giới hạn độ dài ký tự (Tùy chọn)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label
                htmlFor={`inspector-minlen-${field.id}`}
                className="text-[11px] text-muted-foreground"
              >
                Tối thiểu
              </Label>
              <Input
                id={`inspector-minlen-${field.id}`}
                type="number"
                min={0}
                max={2000}
                placeholder="VD: 2"
                value={field.validation?.minLength ?? ""}
                onChange={(event) => {
                  const minLength = parseOptionalInt(event.target.value);
                  onChange({
                    ...field,
                    validation: {
                      ...field.validation,
                      minLength,
                    },
                  });
                }}
              />
            </div>
            <div className="space-y-1">
              <Label
                htmlFor={`inspector-maxlen-${field.id}`}
                className="text-[11px] text-muted-foreground"
              >
                Tối đa
              </Label>
              <Input
                id={`inspector-maxlen-${field.id}`}
                type="number"
                min={1}
                max={2000}
                placeholder="VD: 100"
                value={field.validation?.maxLength ?? ""}
                onChange={(event) => {
                  const maxLength = parseOptionalInt(event.target.value);
                  onChange({
                    ...field,
                    validation: {
                      ...field.validation,
                      maxLength,
                    },
                  });
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {field.type === "number" ? (
        <div className="space-y-2.5 border-t border-border pt-4">
          <p className="text-xs font-semibold text-foreground">
            Giới hạn giá trị số (Tùy chọn)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label
                htmlFor={`inspector-min-${field.id}`}
                className="text-[11px] text-muted-foreground"
              >
                Giá trị nhỏ nhất (Min)
              </Label>
              <Input
                id={`inspector-min-${field.id}`}
                type="number"
                step="any"
                placeholder="VD: 16"
                value={field.validation?.min ?? ""}
                onChange={(event) => {
                  const min = parseOptionalNumber(event.target.value);
                  onChange({
                    ...field,
                    validation: {
                      ...field.validation,
                      min,
                    },
                  });
                }}
              />
            </div>
            <div className="space-y-1">
              <Label
                htmlFor={`inspector-max-${field.id}`}
                className="text-[11px] text-muted-foreground"
              >
                Giá trị lớn nhất (Max)
              </Label>
              <Input
                id={`inspector-max-${field.id}`}
                type="number"
                step="any"
                placeholder="VD: 80"
                value={field.validation?.max ?? ""}
                onChange={(event) => {
                  const max = parseOptionalNumber(event.target.value);
                  onChange({
                    ...field,
                    validation: {
                      ...field.validation,
                      max,
                    },
                  });
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {field.type === "date" ? (
        <div className="space-y-2.5 border-t border-border pt-4">
          <p className="text-xs font-semibold text-foreground">
            Giới hạn khoảng ngày (Tùy chọn)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label
                htmlFor={`inspector-mindate-${field.id}`}
                className="text-[11px] text-muted-foreground"
              >
                Từ ngày
              </Label>
              <Input
                id={`inspector-mindate-${field.id}`}
                type="date"
                value={field.validation?.minDate ?? ""}
                onChange={(event) => {
                  const minDate = event.target.value || undefined;
                  onChange({
                    ...field,
                    validation: {
                      ...field.validation,
                      minDate,
                    },
                  });
                }}
              />
            </div>
            <div className="space-y-1">
              <Label
                htmlFor={`inspector-maxdate-${field.id}`}
                className="text-[11px] text-muted-foreground"
              >
                Đến ngày
              </Label>
              <Input
                id={`inspector-maxdate-${field.id}`}
                type="date"
                value={field.validation?.maxDate ?? ""}
                onChange={(event) => {
                  const maxDate = event.target.value || undefined;
                  onChange({
                    ...field,
                    validation: {
                      ...field.validation,
                      maxDate,
                    },
                  });
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {field.type === "checkbox" ? (
        <div className="space-y-2.5 border-t border-border pt-4">
          <p className="text-xs font-semibold text-foreground">
            Giới hạn số lựa chọn (Tùy chọn)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label
                htmlFor={`inspector-minsel-${field.id}`}
                className="text-[11px] text-muted-foreground"
              >
                Chọn tối thiểu
              </Label>
              <Input
                id={`inspector-minsel-${field.id}`}
                type="number"
                min={0}
                max={field.options.length}
                placeholder="VD: 1"
                value={field.validation?.minSelected ?? ""}
                onChange={(event) => {
                  const minSelected = parseOptionalInt(event.target.value);
                  onChange({
                    ...field,
                    validation: {
                      ...field.validation,
                      minSelected,
                    },
                  });
                }}
              />
            </div>
            <div className="space-y-1">
              <Label
                htmlFor={`inspector-maxsel-${field.id}`}
                className="text-[11px] text-muted-foreground"
              >
                Chọn tối đa
              </Label>
              <Input
                id={`inspector-maxsel-${field.id}`}
                type="number"
                min={1}
                max={field.options.length}
                placeholder={`Tối đa ${field.options.length}`}
                value={field.validation?.maxSelected ?? ""}
                onChange={(event) => {
                  const maxSelected = parseOptionalInt(event.target.value);
                  onChange({
                    ...field,
                    validation: {
                      ...field.validation,
                      maxSelected,
                    },
                  });
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

