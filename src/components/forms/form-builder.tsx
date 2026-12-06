"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Copy,
  Eye,
  FileSliders,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  FormFieldInspector,
  type FieldLockState,
} from "@/components/forms/form-field-inspector";
import { FormPreviewPanel } from "@/components/forms/form-preview-panel";
import { ConfirmationDialog } from "@/components/shared/confirmation-dialog";
import { EventStatusBadge } from "@/components/shared/registration-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FIELD_TYPE_META,
  FORM_FIELD_TYPES,
  MAX_CUSTOM_FIELDS,
  WAVE_QUICK_FIELD_PRESETS,
  createCustomField,
  duplicateCustomField,
  isChoiceFormField,
  sortAndReindexFields,
  type FormField,
  type FormFieldType,
  type FormSchema,
} from "@/lib/form-schema";
import { cn } from "@/lib/utils";
import { formSchemaValidator } from "@/lib/validations/form.schema";
import type { AdminEventFormDto } from "@/services/form.service";

interface FormBuilderProps {
  initialData: AdminEventFormDto;
}

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

function serializeSchema(schema: FormSchema): string {
  return JSON.stringify({
    version: schema.version,
    fields: sortAndReindexFields(schema.fields),
  });
}

export function FormBuilder({ initialData }: FormBuilderProps) {
  const [savedData, setSavedData] = useState<AdminEventFormDto>(initialData);
  const [schema, setSchema] = useState<FormSchema>(initialData.formSchema);
  const [selectedFieldId, setSelectedFieldId] = useState<string>(
    initialData.formSchema.fields[0]?.id ?? "",
  );
  const [activeTab, setActiveTab] = useState<"build" | "preview">("build");
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const [saving, setSaving] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [versionConflict, setVersionConflict] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [fieldPendingDelete, setFieldPendingDelete] =
    useState<FormField | null>(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const orderedFields = useMemo(
    () => sortAndReindexFields(schema.fields),
    [schema.fields],
  );

  const savedFieldIds = useMemo(
    () => new Set(savedData.formSchema.fields.map((field) => field.id)),
    [savedData.formSchema.fields],
  );

  const customFieldCount = useMemo(
    () => orderedFields.filter((field) => !field.isSystem).length,
    [orderedFields],
  );

  const isDirty = useMemo(
    () => serializeSchema(schema) !== serializeSchema(savedData.formSchema),
    [schema, savedData.formSchema],
  );

  const selectedField =
    orderedFields.find((field) => field.id === selectedFieldId) ??
    orderedFields[0] ??
    null;

  // Warn admin before leaving/refreshing browser tab when there are unsaved changes.
  useEffect(() => {
    if (!isDirty) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function getFieldLockState(field: FormField): FieldLockState {
    return {
      isExistingSavedField: savedFieldIds.has(field.id),
      hasRegistrations: savedData.integrity.hasRegistrations,
      totalRegistrations: savedData.integrity.totalRegistrations,
      answeredCount: savedData.integrity.answeredCountsByField[field.id] ?? 0,
      usedOptionIds: savedData.integrity.usedOptionIdsByField[field.id] ?? [],
    };
  }

  function updateFields(nextFields: FormField[]) {
    setSchema({
      version: schema.version,
      fields: sortAndReindexFields(nextFields),
    });
    setSaveError(null);
  }

  function handleFieldChange(updatedField: FormField) {
    updateFields(
      orderedFields.map((field) =>
        field.id === updatedField.id ? updatedField : field,
      ),
    );
  }

  function handleAddField(type: FormFieldType) {
    if (customFieldCount >= MAX_CUSTOM_FIELDS) {
      toast.error(`Mỗi sự kiện chỉ hỗ trợ tối đa ${MAX_CUSTOM_FIELDS} câu hỏi tùy chỉnh.`);
      return;
    }

    const newField = createCustomField(type, orderedFields.length, {
      required: false,
    });
    updateFields([...orderedFields, newField]);
    setSelectedFieldId(newField.id);
    setActiveTab("build");

    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileInspectorOpen(true);
    }
  }

  function handleAddPreset(presetKey: string) {
    if (customFieldCount >= MAX_CUSTOM_FIELDS) {
      toast.error(`Mỗi sự kiện chỉ hỗ trợ tối đa ${MAX_CUSTOM_FIELDS} câu hỏi tùy chỉnh.`);
      return;
    }
    const preset = WAVE_QUICK_FIELD_PRESETS.find((item) => item.key === presetKey);
    if (!preset) return;

    // When registrations already exist, new fields must be optional for data integrity.
    const defaultRequired = !savedData.integrity.hasRegistrations;
    const newField = preset.create(orderedFields.length, defaultRequired);
    updateFields([...orderedFields, newField]);
    setSelectedFieldId(newField.id);
    setActiveTab("build");
    toast.success(`Đã thêm câu hỏi "${newField.label}"`);
  }

  function handleDuplicateField(field: FormField) {
    if (field.isSystem) return;
    if (customFieldCount >= MAX_CUSTOM_FIELDS) {
      toast.error(`Mỗi sự kiện chỉ hỗ trợ tối đa ${MAX_CUSTOM_FIELDS} câu hỏi tùy chỉnh.`);
      return;
    }

    const index = orderedFields.findIndex((item) => item.id === field.id);
    const cloned = duplicateCustomField(field, index + 1);
    const safeCloned: FormField = savedData.integrity.hasRegistrations
      ? { ...cloned, required: false }
      : cloned;

    const next = [...orderedFields];
    next.splice(index + 1, 0, safeCloned);
    updateFields(next);
    setSelectedFieldId(safeCloned.id);
    toast.success(`Đã sao chép câu hỏi "${field.label}"`);
  }

  function handleMoveField(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= orderedFields.length) return;
    const copy = [...orderedFields];
    const currentItem = copy[index];
    const targetItem = copy[target];
    if (!currentItem || !targetItem) return;
    copy[index] = targetItem;
    copy[target] = currentItem;
    updateFields(copy);
  }

  function handleConfirmDeleteField() {
    if (!fieldPendingDelete) return;
    const targetId = fieldPendingDelete.id;
    const remaining = orderedFields.filter((field) => field.id !== targetId);
    updateFields(remaining);
    if (selectedFieldId === targetId) {
      setSelectedFieldId(remaining[0]?.id ?? "");
      setMobileInspectorOpen(false);
    }
    toast.success(`Đã xóa câu hỏi "${fieldPendingDelete.label}"`);
    setFieldPendingDelete(null);
  }

  function handleConfirmResetChanges() {
    setSchema(savedData.formSchema);
    setSelectedFieldId(savedData.formSchema.fields[0]?.id ?? "");
    setSaveError(null);
    setVersionConflict(false);
    setResetDialogOpen(false);
    toast.info("Đã hoàn tác các thay đổi chưa lưu.");
  }

  async function handleReloadFromServer() {
    setReloading(true);
    setSaveError(null);
    try {
      const response = await fetch(`/api/admin/events/${savedData.event.id}/form`, {
        method: "GET",
        cache: "no-store",
      });
      const json = (await response.json()) as {
        data?: AdminEventFormDto;
        error?: { message?: string };
      };

      if (!response.ok || !json.data) {
        throw new Error(json.error?.message ?? "Không thể tải lại cấu hình form.");
      }

      setSavedData(json.data);
      setSchema(json.data.formSchema);
      setSelectedFieldId(json.data.formSchema.fields[0]?.id ?? "");
      setVersionConflict(false);
      toast.success("Đã tải phiên bản form mới nhất từ server.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Không thể tải lại dữ liệu.";
      toast.error(message);
    } finally {
      setReloading(false);
    }
  }

  async function handleSaveForm() {
    setSaveError(null);

    const clientCheck = formSchemaValidator.safeParse({
      version: schema.version,
      fields: orderedFields,
    });

    if (!clientCheck.success) {
      const firstIssue =
        clientCheck.error.issues[0]?.message ??
        "Cấu hình form có trường chưa hợp lệ. Vui lòng kiểm tra lại.";
      setSaveError(firstIssue);
      toast.error(firstIssue);
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/admin/events/${savedData.event.id}/form`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formSchema: clientCheck.data,
          expectedRevision: savedData.revision,
        }),
      });

      const payload = (await response.json()) as {
        data?: AdminEventFormDto;
      } & ApiErrorPayload;

      if (!response.ok || !payload.data) {
        if (payload.error?.code === "FORM_VERSION_CONFLICT") {
          setVersionConflict(true);
        }
        const message =
          payload.error?.message ?? "Không thể lưu form đăng ký. Vui lòng thử lại.";
        setSaveError(message);
        toast.error(message);
        return;
      }

      setSavedData(payload.data);
      setSchema(payload.data.formSchema);
      setVersionConflict(false);
      setSaveError(null);
      toast.success("Đã lưu cấu hình Dynamic Form thành công!");
    } catch {
      const message =
        "Lỗi kết nối khi lưu form. Dữ liệu bạn đang chỉnh sửa vẫn được giữ nguyên.";
      setSaveError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Breadcrumb + Builder Header */}
      <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link href="/admin/events" className="hover:text-foreground">
            Sự kiện
          </Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <Link
            href={`/admin/events/${savedData.event.id}`}
            className="max-w-[200px] truncate hover:text-foreground sm:max-w-xs"
          >
            {savedData.event.title}
          </Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span className="font-semibold text-foreground">
            Registration Form
          </span>
        </nav>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {savedData.event.title}
              </h1>
              <EventStatusBadge status={savedData.event.status} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="secondary" className="font-mono-tabular">
                {orderedFields.length} câu hỏi ({customFieldCount} tùy chỉnh + 2 hệ thống)
              </Badge>
              {isDirty ? (
                <Badge
                  variant="outline"
                  className="border-amber-300 bg-amber-50 font-semibold text-amber-800"
                >
                  <span
                    className="mr-1.5 inline-block size-1.5 rounded-full bg-amber-500"
                    aria-hidden="true"
                  />
                  Có thay đổi chưa lưu
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-emerald-200 bg-emerald-50 font-semibold text-emerald-800"
                >
                  Đã đồng bộ với database
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Chế độ Form Builder"
              className="inline-flex rounded-md border border-border bg-muted/40 p-0.5"
            >
              <Button
                type="button"
                role="tab"
                aria-selected={activeTab === "build"}
                size="sm"
                variant={activeTab === "build" ? "default" : "ghost"}
                className="h-8 gap-1.5 px-3 text-xs"
                onClick={() => setActiveTab("build")}
              >
                <FileSliders className="size-3.5" aria-hidden="true" />
                Thiết kế Form
              </Button>
              <Button
                type="button"
                role="tab"
                aria-selected={activeTab === "preview"}
                size="sm"
                variant={activeTab === "preview" ? "default" : "ghost"}
                className="h-8 gap-1.5 px-3 text-xs"
                onClick={() => setActiveTab("preview")}
              >
                <Eye className="size-3.5" aria-hidden="true" />
                Xem trước
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!isDirty || saving}
              onClick={() => setResetDialogOpen(true)}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Hoàn tác
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={saving || !isDirty}
              onClick={handleSaveForm}
            >
              {saving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save className="size-3.5" aria-hidden="true" />
                  Lưu Form
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Optimistic Concurrency Conflict Banner */}
      {versionConflict ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">Phát hiện xung đột phiên bản form</p>
              <p className="text-xs opacity-90">
                Form này vừa được chỉnh sửa bởi một phiên làm việc khác. Hãy tải
                lại phiên bản mới nhất trước khi tiếp tục để tránh ghi đè dữ liệu.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={reloading}
            onClick={handleReloadFromServer}
            className="bg-background text-foreground"
          >
            {reloading ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="size-3.5" aria-hidden="true" />
            )}
            Tải lại từ server
          </Button>
        </div>
      ) : null}

      {/* Inline Save Error */}
      {saveError && !versionConflict ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{saveError}</span>
        </div>
      ) : null}

      {/* Data Integrity Protection Notice */}
      {savedData.integrity.hasRegistrations ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
        >
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Chế độ bảo toàn dữ liệu cũ đang bật:</strong> Sự kiện đã có{" "}
            <span className="font-mono-tabular font-bold">
              {savedData.integrity.totalRegistrations}
            </span>{" "}
            lượt đăng ký (
            <span className="font-mono-tabular">
              {savedData.integrity.confirmedRegistrations}
            </span>{" "}
            hợp lệ). Các câu hỏi đã có câu trả lời và phương án đã được chọn được
            khóa xóa/đổi loại/đổi ý nghĩa. Bạn vẫn có thể sắp xếp lại thứ tự,
            sửa mô tả/placeholder và thêm câu hỏi tùy chọn (optional) mới.
          </p>
        </div>
      ) : null}

      {/* Main Workspace */}
      {activeTab === "preview" ? (
        <FormPreviewPanel
          eventTitle={savedData.event.title}
          schema={{ version: schema.version, fields: orderedFields }}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left column: Add Toolbar + Ordered Question Cards */}
          <div className="space-y-4 lg:col-span-7">
            {/* Add Question & Quick Presets Card */}
            <Card className="gap-0 border border-border bg-card py-0 shadow-none">
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-foreground">
                      Danh sách câu hỏi
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Chọn câu hỏi để chỉnh sửa chi tiết. Thứ tự từ trên xuống sẽ
                      hiển thị y hệt trên form Runner.
                    </p>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        size="sm"
                        disabled={customFieldCount >= MAX_CUSTOM_FIELDS}
                      >
                        <Plus className="size-4" aria-hidden="true" />
                        Thêm câu hỏi
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64">
                      {FORM_FIELD_TYPES.map((typeKey) => (
                        <DropdownMenuItem
                          key={typeKey}
                          onSelect={() => handleAddField(typeKey)}
                          className="flex flex-col items-start gap-0.5 py-2"
                        >
                          <span className="text-xs font-semibold">
                            {FIELD_TYPE_META[typeKey].label}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {FIELD_TYPE_META[typeKey].description}
                          </span>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* WAVE Social Run Quick Presets */}
                <div className="border-t border-border pt-3">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="size-3 text-primary" aria-hidden="true" />
                    Thêm nhanh câu hỏi Social Run phổ biến
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {WAVE_QUICK_FIELD_PRESETS.map((preset) => (
                      <Button
                        key={preset.key}
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={customFieldCount >= MAX_CUSTOM_FIELDS}
                        onClick={() => handleAddPreset(preset.key)}
                        className="h-7 px-2.5 text-xs"
                      >
                        <Plus className="mr-1 size-3" aria-hidden="true" />
                        {preset.title}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Ordered Question Cards */}
            <div className="space-y-3">
              {orderedFields.map((field, index) => {
                const isSelected = selectedField?.id === field.id;
                const lockState = getFieldLockState(field);
                const hasAnswers = lockState.answeredCount > 0;
                const canDelete = !field.isSystem && !hasAnswers;
                const meta = FIELD_TYPE_META[field.type];

                return (
                  <Card
                    key={field.id}
                    className={cn(
                      "gap-0 border py-0 shadow-none transition-colors",
                      isSelected
                        ? "border-primary bg-[var(--wave-tide-soft)]/35 ring-1 ring-primary/20"
                        : "border-border bg-card hover:border-primary/40",
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFieldId(field.id);
                            if (
                              typeof window !== "undefined" &&
                              window.innerWidth < 1024
                            ) {
                              setMobileInspectorOpen(true);
                            }
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-tabular inline-flex size-5 items-center justify-center rounded bg-muted text-[11px] font-bold text-foreground">
                              {index + 1}
                            </span>
                            <Badge variant="secondary" className="text-[11px]">
                              {meta.shortLabel}
                            </Badge>
                            {field.isSystem ? (
                              <Badge variant="default" className="text-[11px]">
                                Hệ thống
                              </Badge>
                            ) : null}
                            {field.required ? (
                              <Badge
                                variant="outline"
                                className="border-destructive/30 bg-destructive/5 text-[11px] text-destructive"
                              >
                                Bắt buộc
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[11px] text-muted-foreground"
                              >
                                Tùy chọn
                              </Badge>
                            )}
                            {hasAnswers ? (
                              <Badge
                                variant="outline"
                                className="border-amber-300 bg-amber-50 text-[11px] text-amber-800"
                              >
                                <Lock className="mr-1 size-2.5" aria-hidden="true" />
                                {lockState.answeredCount} đã trả lời
                              </Badge>
                            ) : null}
                          </div>

                          <p className="mt-2 text-sm font-bold text-foreground">
                            {field.label.trim() || "(Chưa đặt tiêu đề câu hỏi)"}
                          </p>

                          {field.description ? (
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                              {field.description}
                            </p>
                          ) : null}

                          {isChoiceFormField(field) ? (
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {field.options.slice(0, 5).map((opt) => (
                                <span
                                  key={opt.id}
                                  className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-foreground/85"
                                >
                                  {opt.label.trim() || "(Trống)"}
                                </span>
                              ))}
                              {field.options.length > 5 ? (
                                <span className="font-mono-tabular px-1 py-0.5 text-[11px] text-muted-foreground">
                                  +{field.options.length - 5} lựa chọn
                                </span>
                              ) : null}
                            </div>
                          ) : null}
                        </button>

                        {/* Reorder + Action buttons */}
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <div className="flex items-center gap-0.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              disabled={index === 0}
                              aria-label={`Di chuyển câu hỏi "${field.label}" lên`}
                              onClick={() => handleMoveField(index, -1)}
                            >
                              <ArrowUp className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              disabled={index === orderedFields.length - 1}
                              aria-label={`Di chuyển câu hỏi "${field.label}" xuống`}
                              onClick={() => handleMoveField(index, 1)}
                            >
                              <ArrowDown className="size-3.5" />
                            </Button>
                          </div>

                          <div className="flex items-center gap-0.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              aria-label={`Chỉnh sửa câu hỏi "${field.label}"`}
                              onClick={() => {
                                setSelectedFieldId(field.id);
                                if (
                                  typeof window !== "undefined" &&
                                  window.innerWidth < 1024
                                ) {
                                  setMobileInspectorOpen(true);
                                }
                              }}
                            >
                              <Pencil className="size-3.5" />
                            </Button>

                            {!field.isSystem ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                disabled={customFieldCount >= MAX_CUSTOM_FIELDS}
                                aria-label={`Sao chép câu hỏi "${field.label}"`}
                                title="Sao chép câu hỏi"
                                onClick={() => handleDuplicateField(field)}
                              >
                                <Copy className="size-3.5" />
                              </Button>
                            ) : null}

                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7 text-destructive hover:text-destructive"
                              disabled={!canDelete}
                              aria-label={`Xóa câu hỏi "${field.label}"`}
                              title={
                                field.isSystem
                                  ? "Không thể xóa trường hệ thống"
                                  : hasAnswers
                                    ? "Không thể xóa câu hỏi đã có dữ liệu runner"
                                    : "Xóa câu hỏi"
                              }
                              onClick={() => setFieldPendingDelete(field)}
                            >
                              {!canDelete ? (
                                <Lock className="size-3.5 text-muted-foreground" />
                              ) : (
                                <Trash2 className="size-3.5" />
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Right column (Desktop): Sticky Field Inspector */}
          <div className="hidden lg:sticky lg:top-20 lg:col-span-5 lg:block">
            <Card className="gap-0 border border-border bg-card py-0 shadow-none">
              <CardContent className="max-h-[calc(100vh-7rem)] overflow-y-auto p-5">
                {selectedField ? (
                  <FormFieldInspector
                    field={selectedField}
                    lockState={getFieldLockState(selectedField)}
                    onChange={handleFieldChange}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Chọn một câu hỏi bên trái để chỉnh sửa cấu hình.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Mobile Field Inspector Dialog (< lg) */}
      <Dialog open={mobileInspectorOpen} onOpenChange={setMobileInspectorOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa câu hỏi</DialogTitle>
            <DialogDescription>
              Thay đổi được cập nhật trực tiếp vào bản nháp. Nhấn &ldquo;Lưu Form&rdquo;
              sau khi hoàn tất.
            </DialogDescription>
          </DialogHeader>
          {selectedField ? (
            <FormFieldInspector
              field={selectedField}
              lockState={getFieldLockState(selectedField)}
              onChange={handleFieldChange}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete Question Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(fieldPendingDelete)}
        onOpenChange={(open) => {
          if (!open) setFieldPendingDelete(null);
        }}
        title="Xóa câu hỏi này khỏi form?"
        description={
          fieldPendingDelete
            ? `Câu hỏi "${fieldPendingDelete.label}" sẽ bị xóa khỏi cấu hình form (thay đổi chỉ có hiệu lực vĩnh viễn sau khi bạn nhấn "Lưu Form").`
            : ""
        }
        confirmLabel="Xóa câu hỏi"
        variant="destructive"
        onConfirm={handleConfirmDeleteField}
      />

      {/* Reset Unsaved Changes Confirmation Dialog */}
      <ConfirmationDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        title="Hoàn tác toàn bộ thay đổi chưa lưu?"
        description="Form sẽ được khôi phục về phiên bản đã lưu gần nhất trong database. Các chỉnh sửa chưa lưu sẽ bị hủy."
        confirmLabel="Hoàn tác"
        variant="destructive"
        onConfirm={handleConfirmResetChanges}
      />
    </div>
  );
}
