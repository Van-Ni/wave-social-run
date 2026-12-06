import type { Metadata } from "next";
import Link from "next/link";
import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { redirectIfAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Đăng nhập Admin",
};

interface AdminLoginPageProps {
  searchParams: Promise<{
    registered?: string;
    passwordChanged?: string;
  }>;
}

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  await redirectIfAuthenticated();

  const params = await searchParams;
  const notice =
    params.passwordChanged === "1"
      ? "passwordChanged"
      : params.registered === "1"
        ? "registered"
        : undefined;

  return (
    <AdminAuthShell
      title="Đăng nhập Admin"
      description="Sử dụng tài khoản quản trị WAVE Hub để quản lý sự kiện và danh sách runner."
      footer={
        <>
          Chưa có tài khoản nội bộ?{" "}
          <Link
            href="/admin/register"
            className="font-semibold text-primary hover:underline"
          >
            Đăng ký bằng mã nội bộ
          </Link>
        </>
      }
    >
      <AdminLoginForm notice={notice} />
    </AdminAuthShell>
  );
}
