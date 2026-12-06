"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Check,
  Copy,
  ExternalLink,
  Globe,
  GlobeLock,
  Loader2,
  Lock,
  LockOpen,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmationDialog } from "@/components/shared/confirmation-dialog";
import { Button } from "@/components/ui/button";
import type { AdminEventDto } from "@/services/event.service";

type ConfirmKind = "unpublish" | "archive" | "closeRegistration";

export function AdminEventDetailActions({ event }: { event: AdminEventDto }) {
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [confirmKind, setConfirmKind] = useState<ConfirmKind | null>(null);

  async function invoke(
    endpoint: string,
    successMessage: string,
    onDone?: (updated?: AdminEventDto) => void,
  ) {
    setBusyAction(endpoint);
    try {
      const res = await fetch(`/api/admin/events/${event.id}/${endpoint}`, {
        method: "POST",
      });
      if (res.status === 401) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }
      const payload = (await res.json().catch(() => ({}))) as {
        data?: { event?: AdminEventDto };
        error?: { message?: string };
      };
      if (!res.ok) {
        toast.error(payload.error?.message ?? "Không thể thực hiện thao tác.");
        return;
      }
      toast.success(successMessage);
      if (onDone) {
        onDone(payload.data?.event);
      } else {
        router.refresh();
      }
    } catch {
      toast.error("Không thể kết nối đến máy chủ.");
    } finally {
      setBusyAction(null);
      setConfirmKind(null);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {event.status !== "ARCHIVED" ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/events/${event.id}/edit`}>
              <Pencil className="size-4" />
              Chỉnh sửa
            </Link>
          </Button>
        ) : null}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busyAction !== null}
          onClick={() =>
            void invoke(
              "duplicate",
              "Đã sao chép sự kiện. Hãy nhập ngày chạy & thời gian đăng ký mới.",
              (created) => {
                if (created) {
                  router.push(`/admin/events/${created.id}/edit`);
                  router.refresh();
                }
              },
            )
          }
        >
          {busyAction === "duplicate" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Copy className="size-4" />
          )}
          Sao chép
        </Button>

        {event.status === "DRAFT" ? (
          <Button
            type="button"
            size="sm"
            disabled={busyAction !== null}
            onClick={() =>
              void invoke("publish", "Đã Publish sự kiện thành công.")
            }
          >
            {busyAction === "publish" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Globe className="size-4" />
            )}
            Publish
          </Button>
        ) : null}

        {event.status === "PUBLISHED" ? (
          <>
            {!event.registrationEnabled ? (
              <Button
                type="button"
                size="sm"
                disabled={busyAction !== null}
                onClick={() =>
                  void invoke(
                    "registration/open",
                    "Đã bật mở đăng ký cho sự kiện.",
                  )
                }
              >
                {busyAction === "registration/open" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LockOpen className="size-4" />
                )}
                Mở đăng ký
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busyAction !== null}
                onClick={() => setConfirmKind("closeRegistration")}
              >
                <Lock className="size-4" />
                Đóng đăng ký
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busyAction !== null}
              onClick={() => setConfirmKind("unpublish")}
            >
              <GlobeLock className="size-4" />
              Unpublish
            </Button>
          </>
        ) : null}

        {event.status !== "ARCHIVED" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busyAction !== null}
            onClick={() => setConfirmKind("archive")}
            className="text-destructive hover:text-destructive"
          >
            <Archive className="size-4" />
            Archive
          </Button>
        ) : null}
      </div>

      <ConfirmationDialog
        open={confirmKind !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmKind(null);
        }}
        title={
          confirmKind === "unpublish"
            ? "Hủy công khai (Unpublish) sự kiện?"
            : confirmKind === "closeRegistration"
              ? "Đóng đăng ký thủ công?"
              : "Lưu trữ (Archive) sự kiện?"
        }
        description={
          confirmKind === "unpublish"
            ? `Sự kiện "${event.title}" sẽ quay về trạng thái DRAFT và tạm đóng đăng ký. Toàn bộ dữ liệu runner vẫn được bảo toàn.`
            : confirmKind === "closeRegistration"
              ? `Runner sẽ không thể đăng ký mới cho "${event.title}" cho đến khi bạn bật mở lại.`
              : `Sự kiện "${event.title}" sẽ chuyển sang ARCHIVED và đóng đăng ký. Không xóa cứng dữ liệu; bạn vẫn có thể xem lại hoặc sao chép sự kiện.`
        }
        confirmLabel={
          confirmKind === "unpublish"
            ? "Xác nhận Unpublish"
            : confirmKind === "closeRegistration"
              ? "Xác nhận đóng đăng ký"
              : "Xác nhận Archive"
        }
        variant={confirmKind === "closeRegistration" ? "default" : "destructive"}
        loading={busyAction !== null}
        onConfirm={() => {
          if (confirmKind === "unpublish") {
            void invoke("unpublish", "Đã hủy công khai (DRAFT) và đóng đăng ký.");
          } else if (confirmKind === "closeRegistration") {
            void invoke("registration/close", "Đã đóng đăng ký thủ công.");
          } else if (confirmKind === "archive") {
            void invoke("archive", "Đã lưu trữ (Archive) sự kiện thành công.");
          }
        }}
      />
    </>
  );
}

export function CopyPublicUrlBar({
  slug,
  isPublished,
}: {
  slug: string;
  isPublished: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const relativePath = `/events/${slug}`;

  async function handleCopy() {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${relativePath}`
        : relativePath;

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success("Đã sao chép Public Event URL!");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Không thể sao chép tự động. Vui lòng copy thủ công.");
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Public Event URL
        </p>
        <p className="font-mono-tabular mt-0.5 truncate text-xs font-semibold text-foreground">
          {relativePath}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button type="button" variant="outline" size="xs" onClick={handleCopy}>
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-600" />
              Đã sao chép
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              Copy URL
            </>
          )}
        </Button>

        {isPublished ? (
          <Button asChild variant="outline" size="xs">
            <Link href={relativePath} target="_blank" rel="noopener noreferrer">
              Mở trang
              <ExternalLink className="size-3.5" />
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

