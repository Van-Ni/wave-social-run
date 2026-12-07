import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  FileSliders,
  Plus,
  Ticket,
  Users,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTableShell } from "@/components/shared/data-table-shell";
import { RegistrationProgress } from "@/components/shared/registration-progress";
import {
  EventStatusBadge,
  RegistrationStatusBadge,
} from "@/components/shared/registration-status-badge";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/status-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAdminPage } from "@/lib/auth";
import { formatVietnamDateTime } from "@/lib/date";
import { getAdminDashboardSummary } from "@/services/event.service";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  await requireAdminPage();
  const summary = await getAdminDashboardSummary();
  const { featuredEvent } = summary;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Dashboard"
        description="Tổng quan các sự kiện WAVE Social Run và tình hình đăng ký từ PostgreSQL."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/events/new">
              <Plus className="size-4" />
              Tạo sự kiện mới
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Tổng số sự kiện"
          value={summary.totalEvents}
          helper={`${summary.publishedEvents} sự kiện đang Published`}
          icon={<CalendarDays className="size-4" />}
        />
        <StatCard
          label="Đang mở đăng ký"
          value={summary.openRegistrationEvents}
          helper="Sự kiện đang nhận runner"
          icon={<CalendarCheck2 className="size-4" />}
          accent
        />
        <StatCard
          label="Tổng runner đã xác nhận"
          value={summary.totalConfirmedRunners}
          helper="Trạng thái CONFIRMED"
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="Suất còn lại (nổi bật)"
          value={featuredEvent ? featuredEvent.remainingSlots : 0}
          helper={
            featuredEvent
              ? `${featuredEvent.registeredCount}/${featuredEvent.capacity} runners`
              : "Chưa có sự kiện"
          }
          icon={<Ticket className="size-4" />}
        />
      </div>

      {featuredEvent ? (
        <Card className="gap-0 border border-border bg-card py-0 shadow-none">
          <CardHeader className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <EventStatusBadge status={featuredEvent.status} />
                <RegistrationStatusBadge
                  availability={featuredEvent.registrationAvailability}
                />
              </div>
              <CardTitle className="text-lg font-bold">
                <Link
                  href={`/admin/events/${featuredEvent.id}`}
                  className="hover:text-primary"
                >
                  {featuredEvent.title}
                </Link>
              </CardTitle>
              <p className="font-mono-tabular text-xs text-muted-foreground">
                {featuredEvent.eventDate
                  ? formatVietnamDateTime(featuredEvent.eventDate)
                  : "Chưa thiết lập ngày chạy"}{" "}
                · {featuredEvent.location}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/events/${featuredEvent.id}/checkin`}>
                  <ClipboardCheck className="size-4" />
                  Check-in
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/events/${featuredEvent.id}/registrations`}>
                  <Users className="size-4" />
                  Runners
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/events/${featuredEvent.id}/form`}>
                  <FileSliders className="size-4" />
                  Thiết kế Form
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/events/${featuredEvent.id}/edit`}>
                  Chỉnh sửa
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link href={`/admin/events/${featuredEvent.id}`}>
                  Chi tiết sự kiện
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <RegistrationProgress
              registered={featuredEvent.registeredCount}
              capacity={featuredEvent.capacity}
              availability={featuredEvent.registrationAvailability}
            />
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          title="Chưa có sự kiện nào trong hệ thống"
          description="Tạo sự kiện WAVE Social Run đầu tiên để cấu hình lịch chạy, giới hạn runner và link đăng ký công khai."
          action={
            <Button asChild size="sm">
              <Link href="/admin/events/new">
                <Plus className="size-4" />
                Tạo sự kiện đầu tiên
              </Link>
            </Button>
          }
        />
      )}

      {summary.recentEvents.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              Sự kiện gần đây
            </h2>
            <Button asChild variant="link" size="sm" className="px-0">
              <Link href="/admin/events">
                Xem tất cả sự kiện
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          <DataTableShell>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sự kiện</TableHead>
                  <TableHead>Ngày chạy</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Đăng ký</TableHead>
                  <TableHead className="text-right">Suất</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.recentEvents.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell>
                      <Link
                        href={`/admin/events/${event.id}`}
                        className="font-semibold text-foreground hover:text-primary"
                      >
                        {event.title}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono-tabular whitespace-nowrap text-xs">
                      {event.eventDate
                        ? formatVietnamDateTime(event.eventDate)
                        : "Chưa đặt lịch"}
                    </TableCell>
                    <TableCell>
                      <EventStatusBadge status={event.status} />
                    </TableCell>
                    <TableCell>
                      <RegistrationStatusBadge
                        availability={event.registrationAvailability}
                      />
                    </TableCell>
                    <TableCell className="font-mono-tabular whitespace-nowrap text-right text-xs font-semibold">
                      {event.registeredCount} / {event.capacity}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableShell>
        </div>
      ) : null}
    </div>
  );
}
