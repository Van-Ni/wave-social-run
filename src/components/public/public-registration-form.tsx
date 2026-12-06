"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Lock,
  MapPin,
  TicketX,
} from "lucide-react";
import { DynamicFormRenderer } from "@/components/forms/dynamic-form-renderer";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { WAVE_EASE } from "@/components/public/motion-primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatVietnamDateTime } from "@/lib/date";
import type { RegistrationAvailability } from "@/lib/events";
import {
  validateFormAnswers,
  type DynamicFormValues,
  type FormAnswerValue,
} from "@/lib/validations/form.schema";
import { WAVE_BRAND } from "@/lib/wave-brand";
import type {
  PublicEventDto,
  RegistrationReceiptDto,
} from "@/services/registration.service";

interface PublicRegistrationFormProps {
  event: PublicEventDto;
  idPrefix?: string;
}

interface ApiRegistrationResponse {
  data?: {
    registration: RegistrationReceiptDto;
  };
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

export function PublicRegistrationForm({
  event,
  idPrefix = "runner-reg",
}: PublicRegistrationFormProps) {
  const router = useRouter();
  const { locale } = useLandingLocale();
  const isEn = locale === "en";

  const [availability, setAvailability] = useState<RegistrationAvailability>(
    event.registrationAvailability,
  );
  const [values, setValues] = useState<DynamicFormValues>({});
  const [honeypot, setHoneypot] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<RegistrationReceiptDto | null>(null);

  const submittingRef = useRef(false);

  function handleFieldChange(fieldId: string, value: FormAnswerValue) {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
    setFieldErrors((prev) => {
      if (!prev[fieldId]) return prev;
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
    if (formBannerError) {
      setFormBannerError(null);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    setFormBannerError(null);

    // 1. Instant client-side validation using the exact same validator as backend
    const clientValidation = validateFormAnswers(event.formSchema, values);
    if (!clientValidation.success) {
      setFieldErrors(clientValidation.fieldErrors);
      setFormBannerError(
        isEn
          ? "Please check the highlighted fields before submitting."
          : clientValidation.message,
      );
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFieldErrors({});

    try {
      const response = await fetch(
        `/api/events/${encodeURIComponent(event.slug)}/registrations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            values,
            ...(honeypot ? { website: honeypot } : {}),
          }),
        },
      );

      const json = (await response.json()) as ApiRegistrationResponse;

      if (!response.ok || !json.data?.registration) {
        const code = json.error?.code;
        const message =
          json.error?.message ??
          (isEn
            ? "Could not complete registration. Your answers are preserved — please try again."
            : "Không thể gửi đăng ký lúc này. Thông tin bạn nhập vẫn được giữ nguyên, vui lòng thử lại.");

        // Live state sync if event became SOLD_OUT / CLOSED / NOT_OPEN right before submit
        if (code === "SOLD_OUT") {
          setAvailability("SOLD_OUT");
          router.refresh();
          return;
        }
        if (code === "REGISTRATION_CLOSED") {
          setAvailability("CLOSED");
          router.refresh();
          return;
        }
        if (code === "REGISTRATION_NOT_OPEN") {
          setAvailability("NOT_OPEN");
          router.refresh();
          return;
        }

        if (json.error?.details) {
          const mappedErrors: Record<string, string> = {};
          for (const [key, messages] of Object.entries(json.error.details)) {
            if (messages && messages.length > 0) {
              mappedErrors[key] = messages[0]!;
            }
          }
          setFieldErrors(mappedErrors);
        }

        setFormBannerError(message);
        return;
      }

      setReceipt(json.data.registration);
      setValues({});
      setFieldErrors({});
      setFormBannerError(null);
      router.refresh();
    } catch {
      setFormBannerError(
        isEn
          ? "Network error while submitting. Your entered information is safe — please try again."
          : "Lỗi kết nối mạng khi gửi đăng ký. Thông tin bạn đã điền vẫn được giữ nguyên, vui lòng thử lại.",
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Card className="gap-0 overflow-hidden border border-border bg-card py-0 shadow-none">
      <CardHeader className="border-b border-border bg-[var(--wave-surface)] p-5">
        <div className="space-y-1">
          <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            WAVE Social Run
          </p>
          <CardTitle className="text-lg font-bold tracking-tight text-foreground">
            {event.title}
          </CardTitle>
          <p className="font-mono-tabular text-xs text-muted-foreground">
            {formatVietnamDateTime(event.eventDate)} (ICT) · {event.location}
          </p>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6">
        <AnimatePresence mode="wait">
          {receipt ? (
            <motion.div
              key="state-success"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: WAVE_EASE }}
              className="space-y-5 py-2 text-center"
            >
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="size-6" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xl font-bold uppercase tracking-tight text-foreground">
                  {isEn ? "You're In! See You at WAVE" : "Đăng ký thành công!"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {isEn
                    ? "Your spot has been confirmed. See you at the starting line!"
                    : "Suất tham gia của bạn đã được xác nhận trong hệ thống. Hẹn gặp bạn tại vạch xuất phát!"}
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-border bg-[var(--wave-surface)] p-4 text-left text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                  <span className="font-semibold uppercase tracking-wider text-muted-foreground">
                    {isEn ? "Confirmation ID" : "Mã xác nhận"}
                  </span>
                  <span className="font-mono-tabular rounded bg-[var(--wave-tide-soft)] px-2 py-0.5 font-bold text-primary">
                    WAVE-{receipt.id.slice(0, 8).toUpperCase()}
                  </span>
                </div>
                <p className="font-semibold text-foreground">
                  {receipt.fullName}{" "}
                  <span className="font-mono-tabular font-normal text-muted-foreground">
                    ({receipt.email})
                  </span>
                </p>
                <p className="font-mono-tabular flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="size-3.5 shrink-0 text-primary" />
                  {formatVietnamDateTime(receipt.eventDate)} (ICT)
                </p>
                <p className="flex items-start gap-1.5 text-muted-foreground">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <span>{receipt.location}</span>
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReceipt(null)}
                >
                  {isEn ? "Register another runner" : "Đăng ký cho runner khác"}
                </Button>
                <Button asChild>
                  <a
                    href={WAVE_BRAND.social.instagram.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {isEn ? "Follow @wave.justwave" : "Theo dõi @wave.justwave"}
                    <ExternalLink className="size-4" />
                  </a>
                </Button>
              </div>
            </motion.div>
          ) : availability === "SOLD_OUT" ? (
            <motion.div
              key="state-sold-out"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: WAVE_EASE }}
              className="space-y-4 py-4 text-center"
            >
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[var(--status-soldout-bg)] text-[var(--status-soldout-fg)]">
                <TicketX className="size-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold uppercase tracking-tight text-foreground">
                  {isEn ? "Sold Out" : "Sự kiện đã đủ suất"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {isEn
                    ? "All spots for this Social Run have been filled. Follow @wave.justwave for the next monthly run!"
                    : "Kỳ Social Run này đã đạt đủ số lượng runner tối đa. Hãy theo dõi @wave.justwave để cập nhật kỳ chạy tiếp theo nhé!"}
                </p>
              </div>
              <Button asChild variant="outline">
                <a
                  href={WAVE_BRAND.social.instagram.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Instagram @wave.justwave
                  <ExternalLink className="size-4" />
                </a>
              </Button>
            </motion.div>
          ) : availability === "NOT_OPEN" ? (
            <motion.div
              key="state-not-open"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: WAVE_EASE }}
              className="space-y-4 py-4 text-center"
            >
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[var(--status-notopen-bg)] text-[var(--status-notopen-fg)]">
                <CalendarClock className="size-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold uppercase tracking-tight text-foreground">
                  {isEn ? "Registration Opening Soon" : "Cổng đăng ký sắp mở"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {isEn ? "Registration opens at " : "Cổng đăng ký sẽ mở vào lúc "}
                  <strong className="font-mono-tabular text-foreground">
                    {formatVietnamDateTime(event.registrationOpenAt)} (ICT)
                  </strong>
                  .
                </p>
              </div>
              <Button asChild variant="outline">
                <a
                  href={WAVE_BRAND.social.instagram.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {isEn ? "Get updates on Instagram" : "Nhận thông báo trên Instagram"}
                  <ExternalLink className="size-4" />
                </a>
              </Button>
            </motion.div>
          ) : availability === "CLOSED" ? (
            <motion.div
              key="state-closed"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: WAVE_EASE }}
              className="space-y-4 py-4 text-center"
            >
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[var(--status-closed-bg)] text-[var(--status-closed-fg)]">
                <Lock className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold uppercase tracking-tight text-foreground">
                  {isEn ? "Registration Closed" : "Cổng đăng ký đã đóng"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {isEn
                    ? "Registration for this Social Run is currently closed. Follow WAVE for upcoming monthly sessions."
                    : "Cổng đăng ký của kỳ chạy này hiện đã đóng. Hẹn gặp bạn ở các buổi WAVE Social Run sắp tới!"}
                </p>
              </div>
              <Button asChild variant="outline">
                <a
                  href={WAVE_BRAND.social.instagram.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Instagram @wave.justwave
                  <ExternalLink className="size-4" />
                </a>
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="state-open"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: WAVE_EASE }}
              className="space-y-4"
            >
              {formBannerError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-xs font-medium text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{formBannerError}</span>
                </div>
              ) : null}

              {/* Hidden anti-spam honeypot field */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
              >
                <label htmlFor={`${idPrefix}-website`}>Website</label>
                <input
                  id={`${idPrefix}-website`}
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <DynamicFormRenderer
                schema={event.formSchema}
                values={values}
                errors={fieldErrors}
                submitting={submitting}
                onChange={handleFieldChange}
                onSubmit={handleSubmit}
                submitLabel={isEn ? "Register Now" : "Đăng ký tham gia"}
                idPrefix={idPrefix}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

