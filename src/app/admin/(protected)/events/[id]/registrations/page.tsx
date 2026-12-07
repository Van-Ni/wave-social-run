import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminEventTabs } from "@/components/admin/admin-event-tabs";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminRegistrationsManager } from "@/components/admin/admin-registrations-manager";
import { EventStatusBadge } from "@/components/shared/registration-status-badge";
import { Badge } from "@/components/ui/badge";
import { requireAdminPage } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { listAdminEventRegistrations } from "@/services/registration.service";

export const metadata: Metadata = {
  title: "Quản lý Runner",
};

interface AdminEventRegistrationsPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEventRegistrationsPage({
  params,
}: AdminEventRegistrationsPageProps) {
  await requireAdminPage();
  const { id } = await params;

  let initialData;
  try {
    initialData = await listAdminEventRegistrations(id, {});
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  return (
    <div>
      <AdminPageHeader
        title={`Runners · ${initialData.event.title}`}
        description="Quản lý danh sách đăng ký theo cột động, tìm kiếm, lọc câu trả lời, hủy suất và xuất Excel (.xlsx)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <EventStatusBadge status={initialData.event.status} />
            <Badge variant="secondary" className="font-mono-tabular">
              {initialData.event.confirmedCount} / {initialData.event.capacity}{" "}
              Confirmed
            </Badge>
          </div>
        }
      />

      <AdminEventTabs eventId={initialData.event.id} />

      <AdminRegistrationsManager initialData={initialData} />
    </div>
  );
}
