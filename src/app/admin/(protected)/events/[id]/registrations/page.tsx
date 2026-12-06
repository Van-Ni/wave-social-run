import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Users } from "lucide-react";
import { AdminEventTabs } from "@/components/admin/admin-event-tabs";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { EmptyState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { requireAdminPage } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { getAdminEventById } from "@/services/event.service";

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
        title={`Runners · ${event.title}`}
        description="Quản lý danh sách đăng ký, tìm kiếm, lọc theo câu hỏi động, hủy suất và xuất Excel."
        actions={
          <Badge variant="secondary" className="font-mono-tabular">
            {event.registeredCount} / {event.capacity} Confirmed
          </Badge>
        }
      />

      <AdminEventTabs eventId={event.id} />

      <EmptyState
        icon={<Users className="size-5" aria-hidden="true" />}
        title="Runner Management & Export Excel sẽ triển khai ở Phase 7"
        description={`Sự kiện "${event.title}" hiện có ${event.registeredCount} runner đã xác nhận trên tổng số ${event.capacity} suất.`}
      />
    </div>
  );
}
