import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminCheckInManager } from "@/components/admin/admin-checkin-manager";
import { AdminEventTabs } from "@/components/admin/admin-event-tabs";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { EventStatusBadge } from "@/components/shared/registration-status-badge";
import { Badge } from "@/components/ui/badge";
import { requireAdminPage } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { listAdminEventRegistrations } from "@/services/registration.service";

export const metadata: Metadata = {
  title: "Check-in Runner",
};

interface AdminEventCheckInPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEventCheckInPage({
  params,
}: AdminEventCheckInPageProps) {
  await requireAdminPage();
  const { id } = await params;

  let initialData;
  try {
    initialData = await listAdminEventRegistrations(id, {
      status: "CONFIRMED",
      sortBy: "fullName",
      sortOrder: "asc",
      pageSize: 50,
    });
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  return (
    <div>
      <AdminPageHeader
        title={`Check-in · ${initialData.event.title}`}
        description="Tìm nhanh runner theo tên hoặc email và chạm để đánh dấu check-in ngay tại điểm xuất phát."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <EventStatusBadge status={initialData.event.status} />
            <Badge variant="secondary" className="font-mono-tabular">
              {initialData.event.checkedInCount} /{" "}
              {initialData.event.confirmedCount} đã check-in
            </Badge>
          </div>
        }
      />

      <AdminEventTabs eventId={initialData.event.id} />

      <AdminCheckInManager initialData={initialData} />
    </div>
  );
}

