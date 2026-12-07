"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { useAdminNavigation } from "@/components/admin/admin-navigation-context";
import { PasswordInput } from "@/components/admin/password-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { adminChangePasswordSchema } from "@/lib/validations/auth.schema";

interface ApiErrorResponse {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

export function AdminChangePasswordForm() {
  const router = useRouter();
  const { startNavigation } = useAdminNavigation();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);
    setFieldErrors({});

    const parsed = adminChangePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmNewPassword,
    });

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      const flattened = parsed.error.flatten().fieldErrors;
      for (const [key, messages] of Object.entries(flattened)) {
        if (messages?.[0]) errors[key] = messages[0];
      }
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    let didNavigate = false;
    try {
      const response = await fetch("/api/admin/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => ({}))) as ApiErrorResponse;

      if (!response.ok) {
        if (response.status === 401) {
          toast.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
          didNavigate = true;
          startNavigation("/admin/login");
          router.replace("/admin/login");
          router.refresh();
          return;
        }

        const errors: Record<string, string> = {};
        if (payload.error?.details) {
          for (const [key, messages] of Object.entries(payload.error.details)) {
            if (messages?.[0]) errors[key] = messages[0];
          }
        }
        setFieldErrors(errors);
        const message =
          payload.error?.message ?? "Không thể cập nhật mật khẩu.";
        setFormError(message);
        toast.error(message);
        return;
      }

      didNavigate = true;
      await signOut({ redirect: false });
      toast.success("Đổi mật khẩu thành công. Vui lòng đăng nhập lại.");
      startNavigation("/admin/login");
      router.replace("/admin/login?passwordChanged=1");
      router.refresh();
    } catch {
      const fallback = "Không thể kết nối đến máy chủ. Vui lòng thử lại.";
      setFormError(fallback);
      toast.error(fallback);
    } finally {
      if (!didNavigate) {
        setSubmitting(false);
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] p-3 text-sm text-[var(--status-cancelled-fg)]"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="current-password">Mật khẩu hiện tại</Label>
        <PasswordInput
          id="current-password"
          autoComplete="current-password"
          disabled={submitting}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          aria-invalid={Boolean(fieldErrors.currentPassword)}
          placeholder="Nhập mật khẩu hiện tại"
          className="h-11"
        />
        {fieldErrors.currentPassword ? (
          <p className="text-xs font-medium text-destructive">
            {fieldErrors.currentPassword}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="new-password">Mật khẩu mới</Label>
        <PasswordInput
          id="new-password"
          autoComplete="new-password"
          disabled={submitting}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          aria-invalid={Boolean(fieldErrors.newPassword)}
          placeholder="Tối thiểu 8 ký tự"
          className="h-11"
        />
        {fieldErrors.newPassword ? (
          <p className="text-xs font-medium text-destructive">
            {fieldErrors.newPassword}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirm-new-password">Xác nhận mật khẩu mới</Label>
        <PasswordInput
          id="confirm-new-password"
          autoComplete="new-password"
          disabled={submitting}
          value={confirmNewPassword}
          onChange={(e) => setConfirmNewPassword(e.target.value)}
          aria-invalid={Boolean(fieldErrors.confirmNewPassword)}
          placeholder="Nhập lại mật khẩu mới"
          className="h-11"
        />
        {fieldErrors.confirmNewPassword ? (
          <p className="text-xs font-medium text-destructive">
            {fieldErrors.confirmNewPassword}
          </p>
        ) : null}
      </div>

      <div className="pt-2">
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Đang cập nhật...
            </>
          ) : (
            <>
              <ShieldCheck className="size-4" aria-hidden="true" />
              Cập nhật mật khẩu
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

