import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminEventForm } from "@/components/admin/admin-event-form";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { requireAdminPage } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { getAdminEventById } from "@/services/event.service";

export const metadata: Metadata = {
  title: "Chỉnh sửa sự kiện",
};

interface AdminEditEventPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditEventPage({
  params,
}: AdminEditEventPageProps) {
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
    <div className="space-y-6">
      <AdminPageHeader
        title={`Chỉnh sửa · ${event.title}`}
        description="Cập nhật thông tin sự kiện, thời gian đăng ký và giới hạn runner. Dữ liệu đăng ký và form_schema hiện có được giữ nguyên."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/events/${event.id}`}>
              <ArrowLeft className="size-4" />
              Quay lại chi tiết
            </Link>
          </Button>
        }
      />

      <AdminEventForm mode="edit" event={event} />
    </div>
  );
}

