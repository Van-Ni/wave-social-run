"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminTopLoadingBar } from "@/components/admin/admin-skeletons";
import { PasswordInput } from "@/components/admin/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminRegisterSchema } from "@/lib/validations/auth.schema";

interface ApiErrorResponse {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

export function AdminRegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [signupCode, setSignupCode] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [navigating, setNavigating] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || navigating) return;

    setFormError(null);
    setFieldErrors({});

    const parsed = adminRegisterSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
      signupCode,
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
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => ({}))) as ApiErrorResponse;

      if (!response.ok) {
        const errors: Record<string, string> = {};
        if (payload.error?.details) {
          for (const [key, messages] of Object.entries(payload.error.details)) {
            if (messages?.[0]) errors[key] = messages[0];
          }
        }
        setFieldErrors(errors);
        const message =
          payload.error?.message ?? "Không thể đăng ký tài khoản Admin.";
        setFormError(message);
        toast.error(message);
        return;
      }

      didNavigate = true;
      setNavigating(true);
      toast.success("Đăng ký tài khoản Admin thành công!");
      router.replace("/admin/login?registered=1");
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

  const isBusy = submitting || navigating;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {navigating ? <AdminTopLoadingBar /> : null}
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
        <Label htmlFor="admin-register-name">Họ và tên</Label>
        <Input
          id="admin-register-name"
          autoComplete="name"
          disabled={submitting}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(fieldErrors.name)}
          placeholder="Nguyễn Văn A"
          className="h-11"
        />
        {fieldErrors.name ? (
          <p className="text-xs font-medium text-destructive">
            {fieldErrors.name}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="admin-register-email">Email</Label>
        <Input
          id="admin-register-email"
          type="email"
          autoComplete="email"
          disabled={submitting}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(fieldErrors.email)}
          placeholder="admin@wave.run"
          className="h-11"
        />
        {fieldErrors.email ? (
          <p className="text-xs font-medium text-destructive">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="admin-register-password">Mật khẩu</Label>
        <PasswordInput
          id="admin-register-password"
          autoComplete="new-password"
          disabled={submitting}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(fieldErrors.password)}
          placeholder="Tối thiểu 8 ký tự"
          className="h-11"
        />
        {fieldErrors.password ? (
          <p className="text-xs font-medium text-destructive">
            {fieldErrors.password}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="admin-register-confirm">Xác nhận mật khẩu</Label>
        <PasswordInput
          id="admin-register-confirm"
          autoComplete="new-password"
          disabled={submitting}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          aria-invalid={Boolean(fieldErrors.confirmPassword)}
          placeholder="Nhập lại mật khẩu"
          className="h-11"
        />
        {fieldErrors.confirmPassword ? (
          <p className="text-xs font-medium text-destructive">
            {fieldErrors.confirmPassword}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="admin-signup-code">Admin Signup Code</Label>
        <PasswordInput
          id="admin-signup-code"
          autoComplete="off"
          disabled={submitting}
          value={signupCode}
          onChange={(e) => setSignupCode(e.target.value)}
          aria-invalid={Boolean(fieldErrors.signupCode)}
          placeholder="Nhập mã đăng ký nội bộ"
          className="h-11 font-mono-tabular"
        />
        {fieldErrors.signupCode ? (
          <p className="text-xs font-medium text-destructive">
            {fieldErrors.signupCode}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isBusy}
        className="w-full"
      >
        {isBusy ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {navigating
              ? "Đang chuyển đến trang đăng nhập..."
              : "Đang tạo tài khoản..."}
          </>
        ) : (
          "Tạo tài khoản Admin"
        )}
      </Button>
    </form>
  );
}

