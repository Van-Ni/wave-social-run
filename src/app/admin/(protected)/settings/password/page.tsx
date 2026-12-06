import type { Metadata } from "next";
import { AdminChangePasswordForm } from "@/components/admin/admin-change-password-form";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Đổi mật khẩu Admin",
};

export default async function AdminChangePasswordPage() {
  await requireAdminPage();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Settings"
        description="Quản lý bảo mật tài khoản quản trị WAVE Hub."
      />

      <Card className="max-w-xl gap-0 border border-border bg-card py-0 shadow-none">
        <CardHeader className="border-b border-border p-5 sm:p-6">
          <CardTitle className="text-lg font-bold">Đổi mật khẩu</CardTitle>
          <CardDescription>
            Sau khi đổi mật khẩu thành công, toàn bộ phiên đăng nhập cũ sẽ bị vô
            hiệu hóa và yêu cầu đăng nhập lại.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          <AdminChangePasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
