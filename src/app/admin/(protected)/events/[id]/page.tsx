import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  ClipboardCheck,
  ExternalLink,
  FileSliders,
  ImageIcon,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";
import { AdminEventDetailActions } from "@/components/admin/admin-event-detail-actions";
import { AdminEventTabs } from "@/components/admin/admin-event-tabs";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { EventBannerImage } from "@/components/shared/event-banner-image";
import { RegistrationProgress } from "@/components/shared/registration-progress";
import {
  EventStatusBadge,
  RegistrationStatusBadge,
} from "@/components/shared/registration-status-badge";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdminPage } from "@/lib/auth";
import { formatVietnamDateTime } from "@/lib/date";
import { AppError } from "@/lib/errors";
import { isValidLocationMapUrl } from "@/lib/events";
import { countCustomFields } from "@/lib/form-schema";
import { getAdminEventById } from "@/services/event.service";

export const metadata: Metadata = {
  title: "Chi tiết sự kiện",
};

interface AdminEventDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEventDetailPage({
  params,
}: AdminEventDetailPageProps) {
  await requireAdminPage();
  const { id } = await params;

  let event;
  try {
    event = await getAdminEventById(id);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  return (
    <div>
      <AdminPageHeader
        title={event.title}
        description={
          event.eventDate
            ? `Ngày chạy: ${formatVietnamDateTime(event.eventDate)} · ${event.location}`
            : `${event.location} · Chưa thiết lập lịch chạy`
        }
        actions={<AdminEventDetailActions event={event} />}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <EventStatusBadge status={event.status} />
        <RegistrationStatusBadge
          availability={event.registrationAvailability}
        />
        <span className="font-mono-tabular text-xs text-muted-foreground">
          · Manual switch:{" "}
          <strong className="text-foreground">
            {event.registrationEnabled ? "Enabled" : "Disabled"}
          </strong>
        </span>
      </div>

      <AdminEventTabs eventId={event.id} />

      <div className="space-y-6">
        {event.hasIncompleteSchedule ? (
          <div
            role="status"
            className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--status-soldout-border)] bg-[var(--status-soldout-bg)] p-4 text-sm text-[var(--status-soldout-fg)] sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  Chưa thiết lập ngày &amp; giờ chạy
                </p>
                <p className="text-xs opacity-90">
                  Cần nhập ngày giờ diễn ra cho sự kiện sao chép trước khi có
                  thể Publish.
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="outline" className="bg-white">
              <Link href={`/admin/events/${event.id}/edit`}>
                Thiết lập lịch ngay
              </Link>
            </Button>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Tổng số suất (Capacity)"
            value={event.capacity}
            helper="Giới hạn runner tối đa"
            icon={<Ticket className="size-4" />}
          />
          <StatCard
            label="Đã đăng ký (Confirmed)"
            value={event.registeredCount}
            helper="Không tính CANCELLED"
            icon={<Users className="size-4" />}
            accent
          />
          <StatCard
            label="Suất còn lại"
            value={event.remainingSlots}
            helper="Tự động SOLD_OUT khi về 0"
            icon={<Calendar className="size-4" />}
          />
        </div>

        <Card className="gap-0 border border-border bg-card py-0 shadow-none">
          <CardHeader className="border-b border-border p-5">
            <CardTitle className="text-base font-bold">
              Tổng quan sự kiện &amp; Tiến độ đăng ký
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 p-5">
            <RegistrationProgress
              registered={event.registeredCount}
              capacity={event.capacity}
              availability={event.registrationAvailability}
            />

            <div className="grid gap-4 border-t border-border pt-4 text-sm sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Ngày &amp; giờ sự kiện
                </p>
                <p className="font-mono-tabular font-semibold">
                  {event.eventDate
                    ? formatVietnamDateTime(event.eventDate)
                    : "Chưa thiết lập"}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Địa điểm
                </p>
                <p className="flex items-start gap-1.5 font-semibold">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>{event.location}</span>
                </p>
                {event.locationMapUrl &&
                isValidLocationMapUrl(event.locationMapUrl) ? (
                  <a
                    href={event.locationMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
                  >
                    <span>Mở trên Google Maps</span>
                    <ExternalLink
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                ) : null}
              </div>

              {event.bannerUrl ? (
                <div className="space-y-2 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Banner URL / Static Asset
                  </p>
                  <EventBannerImage
                    src={event.bannerUrl}
                    alt={`Banner ${event.title}`}
                    className="aspect-[16/9] max-w-md rounded-lg border border-border"
                    showErrorFallback
                  />
                  <p className="font-mono-tabular flex items-center gap-1.5 break-all text-xs text-muted-foreground">
                    <ImageIcon className="size-3.5 shrink-0" />
                    <span>{event.bannerUrl}</span>
                  </p>
                </div>
              ) : null}

              <div className="space-y-1 sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Mô tả sự kiện
                </p>
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/85">
                  {event.description || "Chưa có mô tả."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/events/${event.id}/form`}>
                  <FileSliders className="size-4" />
                  Thiết kế Form đăng ký ({countCustomFields(event.formSchema)}{" "}
                  câu hỏi tùy chỉnh)
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/events/${event.id}/registrations`}>
                  <Users className="size-4" />
                  Quản lý Runners ({event.registeredCount})
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link href={`/admin/events/${event.id}/checkin`}>
                  <ClipboardCheck className="size-4" />
                  Check-in ngày chạy
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
