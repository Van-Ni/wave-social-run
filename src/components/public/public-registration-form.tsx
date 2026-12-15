"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Lock,
  MapPin,
} from "lucide-react";
import { DynamicFormRenderer } from "@/components/forms/dynamic-form-renderer";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { WAVE_EASE } from "@/components/public/motion-primitives";
import { RegistrationSoldOutNotice } from "@/components/public/registration-sold-out-notice";
import { EventBannerImage } from "@/components/shared/event-banner-image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  buildGoogleCalendarEventUrl,
  formatVietnamDateTime,
} from "@/lib/date";
import {
  isValidLocationMapUrl,
  type RegistrationAvailability,
} from "@/lib/events";
import { smoothScrollToElement } from "@/lib/smooth-scroll";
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
  /** Optional parent section ID (e.g. `"register-now"`) to scroll cleanly into view on state change */
  scrollSectionId?: string;
  /** Show event description inside the form header (set false when already rendered beside the form) */
  showDescription?: boolean;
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
  scrollSectionId,
  showDescription = true,
}: PublicRegistrationFormProps) {
  const router = useRouter();
  const { locale } = useLandingLocale();
  const isEn = locale === "en";

  const [availabilityOverride, setAvailabilityOverride] =
    useState<RegistrationAvailability | null>(null);
  const availability = availabilityOverride ?? event.registrationAvailability;
  const isSoldOut = availability === "SOLD_OUT" || event.remainingSlots <= 0;
  const isFormLocked = isSoldOut || availability !== "OPEN";
  const [values, setValues] = useState<DynamicFormValues>({});
  const [honeypot, setHoneypot] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<RegistrationReceiptDto | null>(null);

  const submittingRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const cardHeaderRef = useRef<HTMLDivElement>(null);
  const bannerErrorRef = useRef<HTMLDivElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const pendingScrollToResultRef = useRef(false);

  const scrollToRegistrationResult = useCallback(
    (dispatchArrival = false) => {
      if (typeof window === "undefined") return;

      const sectionEl = scrollSectionId
        ? document.getElementById(scrollSectionId)
        : null;
      const cardEl = cardRef.current;
      const headerEl = cardHeaderRef.current ?? cardEl;

      if (!cardEl && !sectionEl) return;

      const hash = scrollSectionId ? `#${scrollSectionId}` : undefined;
      const arrivalSectionId = dispatchArrival ? scrollSectionId : undefined;

      if (sectionEl && cardEl) {
        const sectionTop =
          sectionEl.getBoundingClientRect().top + window.scrollY - 64;
        const cardBottom =
          cardEl.getBoundingClientRect().bottom + window.scrollY;
        const fitsFromSectionTop =
          cardBottom - sectionTop <= window.innerHeight - 16;

        if (fitsFromSectionTop || !headerEl) {
          smoothScrollToElement(sectionEl, {
            offset: 64,
            hash,
            arrivalSectionId,
          });
          return;
        }
      }

      if (headerEl) {
        smoothScrollToElement(headerEl, {
          offset: 76,
          hash,
          arrivalSectionId,
        });
      } else if (sectionEl) {
        smoothScrollToElement(sectionEl, {
          offset: 64,
          hash,
          arrivalSectionId,
        });
      }
    },
    [scrollSectionId],
  );

  const scrollToValidationFeedback = useCallback(() => {
    if (typeof window === "undefined") return;
    window.requestAnimationFrame(() => {
      const firstInvalid = cardRef.current?.querySelector<HTMLElement>(
        '[aria-invalid="true"]',
      );
      const target = firstInvalid ?? bannerErrorRef.current ?? cardHeaderRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (rect.top < 80 || rect.bottom > window.innerHeight) {
        smoothScrollToElement(target, { offset: 96 });
      }
    });
  }, []);

  function scheduleScrollToResult() {
    pendingScrollToResultRef.current = true;
    scrollToRegistrationResult(false);
  }

  function handleStateTransitionComplete() {
    if (!pendingScrollToResultRef.current) return;
    pendingScrollToResultRef.current = false;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        scrollToRegistrationResult(true);
        successHeadingRef.current?.focus({ preventScroll: true });
      });
    });
  }

  function handleFieldChange(fieldId: string, value: FormAnswerValue) {
    if (isFormLocked) return;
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
    if (isFormLocked || submittingRef.current || submitting) return;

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
      scrollToValidationFeedback();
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

        // Live state sync if event became SOLD_OUT or CLOSED right before submit
        if (code === "SOLD_OUT") {
          setAvailabilityOverride("SOLD_OUT");
          scheduleScrollToResult();
          router.refresh();
          return;
        }
        if (code === "REGISTRATION_CLOSED") {
          setAvailabilityOverride("CLOSED");
          scheduleScrollToResult();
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
        scrollToValidationFeedback();
        return;
      }

      setReceipt(json.data.registration);
      setValues({});
      setFieldErrors({});
      setFormBannerError(null);
      scheduleScrollToResult();
      router.refresh();
    } catch {
      setFormBannerError(
        isEn
          ? "Network error while submitting. Your entered information is safe — please try again."
          : "Lỗi kết nối mạng khi gửi đăng ký. Thông tin bạn đã điền vẫn được giữ nguyên, vui lòng thử lại.",
      );
      scrollToValidationFeedback();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Card
      ref={cardRef}
      className="gap-0 overflow-hidden border border-border bg-card py-0 shadow-none [overflow-anchor:none]"
    >
      <EventBannerImage
        src={event.bannerUrl}
        alt={`Banner ${event.title}`}
        className="aspect-[16/9] border-b border-border"
        priority
      />

      <CardHeader
        ref={cardHeaderRef}
        className="border-b border-border bg-[var(--wave-surface)] p-5"
      >
        <div className="space-y-1">
          <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            WAVE Social Run
          </p>
          <CardTitle className="text-lg font-bold tracking-tight text-foreground">
            {event.title}
          </CardTitle>
          <p className="font-mono-tabular text-xs text-muted-foreground">
            {formatVietnamDateTime(event.eventDate)} · {event.location}
          </p>
          {event.locationMapUrl &&
          isValidLocationMapUrl(event.locationMapUrl) ? (
            <div className="pt-1">
              <a
                href={event.locationMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary underline-offset-4 transition-opacity hover:underline hover:opacity-85"
              >
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isEn ? "View on Google Maps" : "Xem trên Google Maps"}
                </span>
                <ExternalLink
                  className="size-3 shrink-0"
                  aria-hidden="true"
                />
              </a>
            </div>
          ) : null}
          {showDescription && !receipt && event.description.trim() ? (
            <p className="mt-3 border-t border-border/70 pt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/85">
              {event.description.trim()}
            </p>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6">
        <AnimatePresence
          mode="wait"
          onExitComplete={handleStateTransitionComplete}
        >
          {receipt ? (
            <motion.div
              key="state-success"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }}
              transition={{ duration: 0.35, ease: WAVE_EASE }}
              className="space-y-5 py-2 text-center"
            >
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="size-6" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <h3
                  ref={successHeadingRef}
                  tabIndex={-1}
                  className="text-xl font-bold uppercase tracking-tight text-foreground outline-none"
                >
                  {isEn ? "You're In! See You at WAVE" : "Đăng ký thành công!"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {isEn
                    ? "Your spot has been confirmed. See you at the starting line!"
                    : "Suất tham gia của bạn đã được xác nhận trong hệ thống. Hẹn gặp bạn tại vạch xuất phát!"}
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-border bg-[var(--wave-surface)] p-4 text-left text-xs">
                <p className="font-semibold text-foreground">
                  {receipt.fullName}{" "}
                  <span className="font-mono-tabular font-normal text-muted-foreground">
                    ({receipt.email})
                  </span>
                </p>
                <p className="font-mono-tabular flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="size-3.5 shrink-0 text-primary" />
                  {formatVietnamDateTime(receipt.eventDate)}
                </p>
                <p className="flex items-start gap-1.5 text-muted-foreground">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <span>{receipt.location}</span>
                </p>
                <div className="pt-1">
                  <a
                    href={buildGoogleCalendarEventUrl({
                      title: receipt.eventTitle || event.title,
                      startDate: receipt.eventDate,
                      location: receipt.location,
                      details: [
                        event.description?.trim().slice(0, 600),
                        receipt.locationMapUrl &&
                        isValidLocationMapUrl(receipt.locationMapUrl)
                          ? `Google Maps: ${receipt.locationMapUrl}`
                          : null,
                        `WAVE Danang (${WAVE_BRAND.social.instagram.href})`,
                      ]
                        .filter(Boolean)
                        .join("\n\n"),
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    <CalendarPlus
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {isEn
                        ? "Add to Google Calendar"
                        : "Thêm vào Google Calendar"}
                    </span>
                    <ExternalLink
                      className="size-3 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                {!isSoldOut ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReceipt(null)}
                  >
                    {isEn
                      ? "Register another runner"
                      : "Đăng ký cho runner khác"}
                  </Button>
                ) : null}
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
          ) : isSoldOut ? (
            <RegistrationSoldOutNotice key="state-sold-out" event={event} />
          ) : (
            <motion.div
              key={`state-form-${availability}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
              transition={{ duration: 0.28, ease: WAVE_EASE }}
              className="space-y-5"
            >
              {isFormLocked ? (
                <div
                  role="status"
                  className="rounded-lg border border-[var(--status-closed-border)] bg-[var(--status-closed-bg)] p-4 text-[var(--status-closed-fg)]"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      <Lock className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-sm font-bold uppercase tracking-tight">
                        {isEn
                          ? "Registration Currently Closed"
                          : "Cổng đăng ký đang đóng"}
                      </h3>
                      <p className="text-xs leading-relaxed opacity-90">
                        {isEn
                          ? "Registration for this Social Run is currently closed. You can preview the form below while registration is locked."
                          : "Cổng đăng ký cho kỳ chạy này hiện đang đóng. Bạn có thể xem trước biểu mẫu bên dưới và theo dõi @wave.justwave để cập nhật thời điểm mở cổng."}
                      </p>
                      <div className="pt-1">
                        <a
                          href={WAVE_BRAND.social.instagram.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4 hover:opacity-80"
                        >
                          {isEn
                            ? "Follow @wave.justwave for updates"
                            : "Theo dõi @wave.justwave để nhận thông báo"}
                          <ExternalLink className="size-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {!isFormLocked && formBannerError ? (
                <div
                  ref={bannerErrorRef}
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
              {!isFormLocked ? (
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
              ) : null}

              <DynamicFormRenderer
                schema={event.formSchema}
                values={values}
                errors={isFormLocked ? {} : fieldErrors}
                disabled={isFormLocked}
                submitting={submitting}
                onChange={handleFieldChange}
                onSubmit={handleSubmit}
                submitLabel={isEn ? "Register Now" : "Đăng ký tham gia"}
                showSubmitButton={!isFormLocked}
                footerSlot={
                  isFormLocked ? (
                    <div className="pt-2">
                      <Button
                        type="button"
                        size="lg"
                        disabled
                        className="h-12 w-full text-sm font-bold"
                      >
                        <Lock className="size-4" aria-hidden="true" />
                        {isEn
                          ? "Registration Currently Closed"
                          : "Cổng đăng ký đang đóng"}
                      </Button>
                    </div>
                  ) : undefined
                }
                idPrefix={idPrefix}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

