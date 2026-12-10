"use client";

import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Eye,
  Monitor,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import { DynamicFormRenderer } from "@/components/forms/dynamic-form-renderer";
import { EventBannerImage } from "@/components/shared/event-banner-image";
import { WaveLogo } from "@/components/shared/wave-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { FormSchema } from "@/lib/form-schema";
import { cn } from "@/lib/utils";
import {
  validateFormAnswers,
  type DynamicFormValues,
  type FormAnswerValue,
  type ValidatedFormSubmission,
} from "@/lib/validations/form.schema";

interface FormPreviewPanelProps {
  eventTitle: string;
  bannerUrl?: string | null;
  schema: FormSchema;
}

export function FormPreviewPanel({
  eventTitle,
  bannerUrl,
  schema,
}: FormPreviewPanelProps) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [values, setValues] = useState<DynamicFormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [validatedResult, setValidatedResult] =
    useState<ValidatedFormSubmission | null>(null);

  function handleFieldChange(fieldId: string, value: FormAnswerValue) {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
    setErrors((prev) => {
      if (!prev[fieldId]) return prev;
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
    if (validatedResult) {
      setValidatedResult(null);
    }
  }

  function handlePreviewSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Strictly client-side preview validation — NEVER calls any API or writes to DB.
    const result = validateFormAnswers(schema, values);
    if (!result.success) {
      setErrors(result.fieldErrors);
      setValidatedResult(null);
      return;
    }

    setErrors({});
    setValidatedResult(result.data);
  }

  function handleResetPreview() {
    setValues({});
    setErrors({});
    setValidatedResult(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-[var(--wave-tide-soft)] text-primary">
            <Eye className="size-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">
              Chế độ xem trước (Admin Form Preview)
            </p>
            <p className="text-xs text-muted-foreground">
              Thử nhập dữ liệu và kiểm tra validation giống trang Runner thực tế.
              Preview <strong>không lưu vào database</strong> và không làm thay
              đổi số suất đăng ký.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Chọn kích thước màn hình xem trước"
            className="inline-flex rounded-md border border-border bg-muted/40 p-0.5"
          >
            <Button
              type="button"
              size="sm"
              variant={viewport === "desktop" ? "default" : "ghost"}
              className="h-8 gap-1.5 px-3 text-xs"
              onClick={() => setViewport("desktop")}
            >
              <Monitor className="size-3.5" aria-hidden="true" />
              Desktop
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewport === "mobile" ? "default" : "ghost"}
              className="h-8 gap-1.5 px-3 text-xs"
              onClick={() => setViewport("mobile")}
            >
              <Smartphone className="size-3.5" aria-hidden="true" />
              Mobile
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9"
            onClick={handleResetPreview}
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Xóa dữ liệu thử
          </Button>
        </div>
      </div>

      <div className="flex justify-center rounded-xl border border-dashed border-border bg-muted/30 p-4 sm:p-8">
        <div
          className={cn(
            "w-full transition-all duration-200",
            viewport === "mobile" ? "max-w-[390px]" : "max-w-2xl",
          )}
        >
          <Card className="gap-0 overflow-hidden border border-border bg-card py-0 shadow-sm">
            <EventBannerImage
              src={bannerUrl}
              alt={`Banner ${eventTitle}`}
              className="aspect-[16/9] border-b border-border"
              errorClassName="m-4"
              showErrorFallback
            />
            <CardHeader className="border-b border-border bg-[var(--wave-tide)] px-5 py-5 text-white sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <WaveLogo variant="white" size="sm" />
                <Badge
                  variant="outline"
                  className="border-white/35 bg-white/15 font-mono-tabular text-[11px] uppercase tracking-wider text-white"
                >
                  Preview Mode
                </Badge>
              </div>
              <h2 className="font-display mt-3 text-xl font-bold uppercase tracking-tight sm:text-2xl">
                {eventTitle}
              </h2>
              <p className="text-xs text-white/85">
                Form đăng ký tham gia WAVE Social Run · Giao diện Runner Public
              </p>
            </CardHeader>

            <CardContent className="space-y-5 p-5 sm:p-6">
              {validatedResult ? (
                <div
                  role="status"
                  className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"
                >
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2
                      className="size-4 text-emerald-600"
                      aria-hidden="true"
                    />
                    Validation hợp lệ (chế độ Preview — không ghi database)
                  </div>
                  <p className="text-xs text-emerald-900">
                    System fields:{" "}
                    <strong>{validatedResult.fullName}</strong> (
                    <span className="font-mono-tabular">
                      {validatedResult.normalizedEmail}
                    </span>
                    ) · Dynamic answers:{" "}
                    <span className="font-mono-tabular font-semibold">
                      {Object.keys(validatedResult.answers).length}
                    </span>{" "}
                    câu trả lời hợp lệ.
                  </p>
                </div>
              ) : null}

              <DynamicFormRenderer
                schema={schema}
                values={values}
                errors={errors}
                onChange={handleFieldChange}
                onSubmit={handlePreviewSubmit}
                submitLabel="Kiểm tra đăng ký (Preview)"
                idPrefix="preview-field"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

