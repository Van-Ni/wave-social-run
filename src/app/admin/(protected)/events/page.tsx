import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminEventsManager } from "@/components/admin/admin-events-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { requireAdminPage } from "@/lib/auth";
import { listAdminEvents } from "@/services/event.service";

export const metadata: Metadata = {
  title: "Quản lý sự kiện",
};

export default async function AdminEventsPage() {
  await requireAdminPage();
  const initialData = await listAdminEvents({
    sortBy: "eventDate",
    sortOrder: "desc",
    page: 1,
    pageSize: 10,
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Events"
        description="Tạo mới, chỉnh sửa, sao chép, publish và quản lý mở/đóng đăng ký cho từng kỳ WAVE Social Run."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/events/new">
              <Plus className="size-4" />
              Tạo sự kiện mới
            </Link>
          </Button>
        }
      />

      <AdminEventsManager initialData={initialData} />
    </div>
  );
}
