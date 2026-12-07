"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RefreshCw } from "lucide-react";
import { ErrorState } from "@/components/shared/status-states";
import { Button } from "@/components/ui/button";

export default function AdminProtectedError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error digest only — never expose sensitive details
    if (error.digest) {
      console.error("[AdminError]", error.digest);
    }
  }, [error.digest]);

  return (
    <div className="py-10">
      <ErrorState
        title="Không thể tải trang quản trị"
        description="Đã có lỗi xảy ra khi kết nối hoặc tải dữ liệu từ hệ thống. Bạn có thể thử tải lại trang hoặc quay về Dashboard."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button type="button" size="sm" onClick={reset}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Thử tải lại
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin">
                <Home className="size-4" aria-hidden="true" />
                Về Dashboard
              </Link>
            </Button>
          </div>
        }
      />
    </div>
  );
}

