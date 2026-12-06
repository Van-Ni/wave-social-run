import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminEventForm } from "@/components/admin/admin-event-form";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Tạo sự kiện mới",
};

export default async function AdminNewEventPage() {
  await requireAdminPage();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Tạo sự kiện mới"
        description="Sự kiện mới mặc định lưu ở trạng thái DRAFT và chưa mở đăng ký. Thời gian nhập theo giờ Việt Nam (Asia/Ho_Chi_Minh)."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/events">
              <ArrowLeft className="size-4" />
              Quay lại danh sách
            </Link>
          </Button>
        }
      />

      <AdminEventForm mode="create" />
    </div>
  );
}
