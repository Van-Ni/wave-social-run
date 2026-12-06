import type { Metadata } from "next";
import Link from "next/link";
import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminRegisterForm } from "@/components/admin/admin-register-form";
import { redirectIfAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Đăng ký Admin",
};

export default async function AdminRegisterPage() {
  await redirectIfAuthenticated();

  return (
    <AdminAuthShell
      title="Đăng ký tài khoản Admin"
      description="Chỉ dành cho ban tổ chức WAVE có mã đăng ký nội bộ."
      footer={
        <>
          Đã có tài khoản?{" "}
          <Link
            href="/admin/login"
            className="font-semibold text-primary hover:underline"
          >
            Đăng nhập ngay
          </Link>
        </>
      }
    >
      <AdminRegisterForm />
    </AdminAuthShell>
  );
}
