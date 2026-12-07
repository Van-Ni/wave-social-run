"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { AdminTopLoadingBar } from "@/components/admin/admin-skeletons";
import { PasswordInput } from "@/components/admin/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminLoginSchema } from "@/lib/validations/auth.schema";

interface AdminLoginFormProps {
  notice?: "registered" | "passwordChanged";
}

export function AdminLoginForm({ notice }: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [navigating, setNavigating] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || navigating) return;

    setFormError(null);
    setFieldErrors({});

    const parsed = adminLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      const flattened = parsed.error.flatten().fieldErrors;
      if (flattened.email?.[0]) errors.email = flattened.email[0];
      if (flattened.password?.[0]) errors.password = flattened.password[0];
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    let didNavigate = false;
    try {
      const result = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        redirect: false,
      });

      if (!result || result.error) {
        const message =
          result?.code === "RATE_LIMITED"
            ? "Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút."
            : "Email hoặc mật khẩu không chính xác.";
        setFormError(message);
        toast.error(message);
        return;
      }

      didNavigate = true;
      setNavigating(true);
      toast.success("Đăng nhập thành công!");
      router.replace("/admin");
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

  const isBusy = submitting || navigating;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {navigating ? <AdminTopLoadingBar /> : null}
      {notice === "registered" ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-md border border-[var(--status-open-border)] bg-[var(--status-open-bg)] p-3 text-sm text-[var(--status-open-fg)]"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>Đăng ký tài khoản Admin thành công. Vui lòng đăng nhập.</span>
        </div>
      ) : null}

      {notice === "passwordChanged" ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-md border border-[var(--status-open-border)] bg-[var(--status-open-bg)] p-3 text-sm text-[var(--status-open-fg)]"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Đổi mật khẩu thành công. Các phiên cũ đã bị vô hiệu hóa, vui lòng
            đăng nhập lại.
          </span>
        </div>
      ) : null}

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
        <Label htmlFor="admin-login-email">Email</Label>
        <Input
          id="admin-login-email"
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
        <Label htmlFor="admin-login-password">Mật khẩu</Label>
        <PasswordInput
          id="admin-login-password"
          autoComplete="current-password"
          disabled={submitting}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(fieldErrors.password)}
          placeholder="••••••••"
          className="h-11"
        />
        {fieldErrors.password ? (
          <p className="text-xs font-medium text-destructive">
            {fieldErrors.password}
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
            {navigating ? "Đang vào trang quản trị..." : "Đang đăng nhập..."}
          </>
        ) : (
          "Đăng nhập"
        )}
      </Button>
    </form>
  );
}

