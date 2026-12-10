"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Loader2,
  MapPin,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { useAdminNavigation } from "@/components/admin/admin-navigation-context";
import { ConfirmationDialog } from "@/components/shared/confirmation-dialog";
import { EventBannerImage } from "@/components/shared/event-banner-image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  formatVietnamDateInput,
  formatVietnamDateTimeInput,
  formatVietnamTimeInput,
} from "@/lib/date";
import { isValidBannerUrl, isValidLocationMapUrl } from "@/lib/events";
import {
  createEventSchema,
  updateEventSchema,
} from "@/lib/validations/event.schema";
import type { AdminEventDto } from "@/services/event.service";

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

interface AdminEventFormProps {
  mode: "create" | "edit";
  event?: AdminEventDto;
}

export function AdminEventForm({ mode, event }: AdminEventFormProps) {
  const router = useRouter();
  const { startNavigation } = useAdminNavigation();
  const isEdit = mode === "edit" && Boolean(event);

  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [locationMapUrl, setLocationMapUrl] = useState(
    event?.locationMapUrl ?? "",
  );
  const [eventDatePart, setEventDatePart] = useState(
    formatVietnamDateInput(event?.eventDate),
  );
  const [eventTimePart, setEventTimePart] = useState(
    formatVietnamTimeInput(event?.eventDate) || (isEdit ? "" : "05:30"),
  );
  const [bannerUrl, setBannerUrl] = useState(event?.bannerUrl ?? "");
  const [capacity, setCapacity] = useState(
    event ? String(event.capacity) : "100",
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<Record<
    string,
    unknown
  > | null>(null);

  function buildRawPayload(): Record<string, unknown> {
    const combinedEventDate =
      eventDatePart && eventTimePart ? `${eventDatePart}T${eventTimePart}` : "";

    return {
      title,
      description,
      location,
      locationMapUrl,
      eventDate: combinedEventDate,
      capacity,
      bannerUrl,
      ...(!isEdit ? { registrationEnabled: false } : {}),
    };
  }

  function validateForm(): Record<string, unknown> | null {
    setFormError(null);
    setFieldErrors({});

    const raw = buildRawPayload();
    const schema = isEdit ? updateEventSchema : createEventSchema;
    const parsed = schema.safeParse(raw);

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      const flattened = parsed.error.flatten().fieldErrors;
      for (const [key, messages] of Object.entries(flattened)) {
        if (messages?.[0]) errors[key] = messages[0];
      }
      setFieldErrors(errors);
      setFormError("Vui lòng kiểm tra lại các trường thông tin bên dưới.");
      return null;
    }

    if (
      isEdit &&
      event &&
      parsed.data.capacity < event.registeredCount
    ) {
      setFieldErrors({
        capacity: `Không thể giảm dưới ${event.registeredCount} (số runner đã xác nhận).`,
      });
      setFormError(
        `Không thể giảm số lượng tối đa xuống dưới ${event.registeredCount} runner đã xác nhận.`,
      );
      return null;
    }

    return raw;
  }

  async function submitPayload(payload: Record<string, unknown>) {
    if (submitting) return;
    setSubmitting(true);
    setFormError(null);

    let didNavigate = false;
    try {
      const endpoint =
        isEdit && event
          ? `/api/admin/events/${event.id}`
          : "/api/admin/events";
      const method = isEdit ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => ({}))) as
        | { data?: { event?: AdminEventDto } }
        | ApiErrorPayload;

      if (!response.ok) {
        if (response.status === 401) {
          toast.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
          didNavigate = true;
          startNavigation("/admin/login");
          router.replace("/admin/login");
          router.refresh();
          return;
        }

        const errObj = "error" in data ? data.error : undefined;
        const errors: Record<string, string> = {};
        if (errObj?.details) {
          for (const [key, messages] of Object.entries(errObj.details)) {
            if (messages?.[0]) errors[key] = messages[0];
          }
        }
        setFieldErrors(errors);
        const msg = errObj?.message ?? "Không thể lưu thông tin sự kiện.";
        setFormError(msg);
        toast.error(msg);
        return;
      }

      const savedEvent =
        "data" in data && data.data?.event ? data.data.event : event;

      toast.success(
        isEdit
          ? "Đã cập nhật thông tin sự kiện."
          : "Đã tạo sự kiện bản nháp (DRAFT) thành công.",
      );

      didNavigate = true;
      setConfirmOpen(false);
      setPendingPayload(null);
      const targetHref = savedEvent
        ? `/admin/events/${savedEvent.id}`
        : "/admin/events";
      startNavigation(targetHref);
      router.push(targetHref);
      router.refresh();
    } catch {
      const msg = "Không thể kết nối đến máy chủ. Vui lòng thử lại.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      if (!didNavigate) {
        setSubmitting(false);
        setConfirmOpen(false);
        setPendingPayload(null);
      }
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload = validateForm();
    if (!payload) return;

    // Ask confirmation for important changes on already-published events.
    if (isEdit && event && event.status === "PUBLISHED") {
      const capacityChanged = Number(capacity) !== event.capacity;
      const scheduleChanged =
        `${eventDatePart}T${eventTimePart}` !==
        formatVietnamDateTimeInput(event.eventDate);

      if (capacityChanged || scheduleChanged) {
        setPendingPayload(payload);
        setConfirmOpen(true);
        return;
      }
    }

    void submitPayload(payload);
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {isEdit && event?.hasIncompleteSchedule ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-[var(--status-soldout-border)] bg-[var(--status-soldout-bg)] p-4 text-sm text-[var(--status-soldout-fg)]"
          >
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                Sự kiện vừa được sao chép — cần thiết lập thời gian mới
              </p>
              <p className="mt-0.5 text-xs opacity-90">
                Hệ thống không tái sử dụng ngày giờ chạy cũ. Hãy nhập ngày và
                giờ xuất phát mới rồi lưu lại trước khi Publish.
              </p>
            </div>
          </div>
        ) : null}

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] p-4 text-sm text-[var(--status-cancelled-fg)]"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{formError}</span>
          </div>
        ) : null}

        {/* Basic Information */}
        <Card className="gap-0 border border-border bg-card py-0 shadow-none">
          <CardHeader className="border-b border-border p-5">
            <CardTitle className="text-base font-bold">
              Thông tin cơ bản
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="space-y-1.5">
              <Label htmlFor="event-title">
                Tên sự kiện <span className="text-destructive">*</span>
              </Label>
              <Input
                id="event-title"
                disabled={submitting}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-invalid={Boolean(fieldErrors.title)}
                placeholder="WAVE Social Run — ONUS Danang"
                className="h-10"
              />
              {fieldErrors.title ? (
                <p className="text-xs font-medium text-destructive">
                  {fieldErrors.title}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-description">Mô tả sự kiện</Label>
              <Textarea
                id="event-description"
                rows={4}
                disabled={submitting}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-invalid={Boolean(fieldErrors.description)}
                placeholder="Thông tin cung đường 5KM, thời gian check-in, pacer, điểm giãn cơ & giao lưu..."
              />
              {fieldErrors.description ? (
                <p className="text-xs font-medium text-destructive">
                  {fieldErrors.description}
                </p>
              ) : null}
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="event-location">
                  Địa điểm <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="event-location"
                  disabled={submitting}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.location)}
                  placeholder="ONUS Private Fitness — 9 Đảo Xanh 3, Hòa Cường, Đà Nẵng"
                  className="h-10"
                />
                {fieldErrors.location ? (
                  <p className="text-xs font-medium text-destructive">
                    {fieldErrors.location}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-location-map-url">
                  Link Google Maps địa điểm (tùy chọn)
                </Label>
                <Input
                  id="event-location-map-url"
                  type="url"
                  disabled={submitting}
                  value={locationMapUrl}
                  onChange={(e) => setLocationMapUrl(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.locationMapUrl)}
                  placeholder="https://maps.app.goo.gl/... hoặc https://www.google.com/maps/..."
                  className="h-10"
                />
                {fieldErrors.locationMapUrl ? (
                  <p className="text-xs font-medium text-destructive">
                    {fieldErrors.locationMapUrl}
                  </p>
                ) : null}
                {locationMapUrl.trim() &&
                isValidLocationMapUrl(locationMapUrl) ? (
                  <a
                    href={locationMapUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 pt-0.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
                  >
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Mở thử trên Google Maps</span>
                    <ExternalLink
                      className="size-3 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-banner-url">
                Banner URL hoặc đường dẫn tĩnh (tùy chọn)
              </Label>
              <Input
                id="event-banner-url"
                disabled={submitting}
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                aria-invalid={Boolean(fieldErrors.bannerUrl)}
                placeholder="/images/wave-hero-banner.jpg hoặc https://..."
                className="h-10"
              />
              {fieldErrors.bannerUrl ? (
                <p className="text-xs font-medium text-destructive">
                  {fieldErrors.bannerUrl}
                </p>
              ) : null}
              {bannerUrl.trim() && isValidBannerUrl(bannerUrl) ? (
                <div className="pt-1.5">
                  <EventBannerImage
                    src={bannerUrl}
                    alt={title ? `Banner ${title}` : "Xem trước ảnh banner"}
                    className="aspect-[16/9] max-w-sm rounded-lg border border-border"
                    showErrorFallback
                  />
                </div>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="event-date-input">
                  Ngày diễn ra{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="event-date-input"
                  type="date"
                  disabled={submitting}
                  value={eventDatePart}
                  onChange={(e) => setEventDatePart(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.eventDate)}
                  className="h-10 font-mono-tabular"
                />
                {fieldErrors.eventDate ? (
                  <p className="text-xs font-medium text-destructive">
                    {fieldErrors.eventDate}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-time-input">
                  Giờ xuất phát{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="event-time-input"
                  type="time"
                  disabled={submitting}
                  value={eventTimePart}
                  onChange={(e) => setEventTimePart(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.eventDate)}
                  className="h-10 font-mono-tabular"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Registration Configuration */}
        <Card className="gap-0 border border-border bg-card py-0 shadow-none">
          <CardHeader className="border-b border-border p-5">
            <CardTitle className="text-base font-bold">
              Cấu hình đăng ký
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="max-w-xs space-y-1.5">
              <Label htmlFor="event-capacity">
                Số lượng tối đa (Capacity){" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="event-capacity"
                type="number"
                min={isEdit && event ? Math.max(1, event.registeredCount) : 1}
                step={1}
                disabled={submitting}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                aria-invalid={Boolean(fieldErrors.capacity)}
                className="h-10 font-mono-tabular"
              />
              {isEdit && event && event.registeredCount > 0 ? (
                <p className="font-mono-tabular text-[11px] text-muted-foreground">
                  Đã xác nhận: {event.registeredCount} runner (không thể giảm
                  thấp hơn).
                </p>
              ) : null}
              {fieldErrors.capacity ? (
                <p className="text-xs font-medium text-destructive">
                  {fieldErrors.capacity}
                </p>
              ) : null}
            </div>

            {!isEdit ? (
              <div className="flex items-start gap-2.5 rounded-md border border-border bg-muted/40 p-3.5 text-xs text-muted-foreground">
                <Checkbox id="reg-enabled-default" checked={false} disabled />
                <label htmlFor="reg-enabled-default" className="leading-relaxed">
                  <span className="font-semibold text-foreground">
                    Trạng thái mặc định: Bản nháp (DRAFT) · Chưa mở đăng ký.
                  </span>{" "}
                  Sau khi lưu, bạn chỉ cần Publish sự kiện và bấm nút{" "}
                  <strong className="text-foreground">Mở đăng ký</strong> để bắt
                  đầu nhận runner (tự khóa khi đủ suất hoặc khi bạn bấm Đóng đăng
                  ký).
                </label>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-wrap justify-end gap-2">
          <Button asChild variant="outline" disabled={submitting}>
            <Link
              href={isEdit && event ? `/admin/events/${event.id}` : "/admin/events"}
            >
              Hủy
            </Link>
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Đang lưu...
              </>
            ) : (
              <>
                <Save className="size-4" aria-hidden="true" />
                {isEdit ? "Lưu thay đổi" : "Lưu bản nháp (Draft)"}
              </>
            )}
          </Button>
        </div>
      </form>

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) setPendingPayload(null);
        }}
        title="Xác nhận thay đổi sự kiện đang Published?"
        description="Bạn đang thay đổi giới hạn người tham gia hoặc thời gian của một sự kiện đã công khai. Các thay đổi này sẽ có hiệu lực ngay lập tức đối với trạng thái đăng ký."
        confirmLabel="Xác nhận lưu thay đổi"
        variant="default"
        loading={submitting}
        onConfirm={() => {
          if (pendingPayload) {
            void submitPayload(pendingPayload);
          }
        }}
      />
    </>
  );
}

