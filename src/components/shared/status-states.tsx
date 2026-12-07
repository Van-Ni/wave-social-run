import type { ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface StateBaseProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function LoadingState({
  label = "Đang tải dữ liệu...",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-border bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <Loader2
        aria-hidden="true"
        className="size-6 animate-spin text-primary"
      />
      <p className="mt-3 text-sm font-medium text-muted-foreground">{label}</p>
    </div>
  );
}

export function TableSkeletonState({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải bảng dữ liệu"
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-card p-4",
        className,
      )}
    >
      {/* Header strip */}
      <div className="flex items-center gap-4 border-b border-border bg-muted/45 px-3 py-2.5 rounded-t-md">
        <Skeleton className="h-3.5 w-32 sm:w-44" />
        <Skeleton className="hidden h-3.5 w-24 sm:block" />
        <Skeleton className="hidden h-3.5 w-28 md:block" />
        <Skeleton className="ml-auto h-3.5 w-16" />
        <Skeleton className="h-3.5 w-14" />
      </div>

      {/* Realistic data rows */}
      <div className="divide-y divide-border/70">
        {Array.from({ length: rows }, (_, index) => {
          const titleWidth =
            index % 3 === 0 ? "w-44 sm:w-56" : index % 3 === 1 ? "w-36 sm:w-48" : "w-40 sm:w-52";
          return (
            <div
              key={index}
              className="flex items-center gap-4 px-3 py-3.5"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className={cn("h-4 max-w-full", titleWidth)} />
                <Skeleton className="h-3 w-28 sm:hidden" />
              </div>
              <Skeleton className="hidden h-3.5 w-28 sm:block" />
              <Skeleton className="hidden h-5 w-20 rounded-full md:block" />
              <Skeleton className="hidden h-5 w-20 rounded-full lg:block" />
              <Skeleton className="ml-auto h-4 w-14" />
              <Skeleton className="size-7 shrink-0 rounded-md" />
            </div>
          );
        })}
      </div>
      <span className="sr-only">Đang tải dữ liệu...</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: StateBaseProps & { icon?: ReactNode }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex size-11 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
        {icon ?? <Inbox className="size-5" aria-hidden="true" />}
      </div>
      <h3 className="mt-4 text-base font-bold text-foreground">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Không thể tải dữ liệu",
  description = "Đã có sự cố xảy ra. Vui lòng thử lại sau ít phút.",
  onRetry,
  action,
  className,
}: Partial<StateBaseProps> & { onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)]/60 px-6 py-10 text-center",
        className,
      )}
    >
      <div className="flex size-11 items-center justify-center rounded-full border border-[var(--status-cancelled-border)] bg-background text-destructive">
        <AlertCircle className="size-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-bold text-foreground">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? (
        <div className="mt-5">{action}</div>
      ) : onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-5"
        >
          <RefreshCw className="size-4" />
          Thử lại
        </Button>
      ) : null}
    </div>
  );
}

export function SuccessState({
  title,
  description,
  action,
  className,
}: StateBaseProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-[var(--status-open-border)] bg-[var(--status-open-bg)]/60 px-6 py-10 text-center",
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-full border border-[var(--status-open-border)] bg-background text-[var(--status-open-fg)]">
        <CheckCircle2 className="size-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-bold text-foreground">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

