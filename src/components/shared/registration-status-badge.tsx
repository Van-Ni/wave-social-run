import { Badge } from "@/components/ui/badge";
import type {
  MockEventStatus,
  MockRegistrationAvailability,
  MockRegistrationStatus,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const AVAILABILITY_CONFIG: Record<
  MockRegistrationAvailability,
  { label: string; dotClass: string; className: string }
> = {
  OPEN: {
    label: "Đang mở đăng ký",
    dotClass: "bg-[var(--status-open-fg)]",
    className:
      "border-[var(--status-open-border)] bg-[var(--status-open-bg)] text-[var(--status-open-fg)]",
  },
  NOT_OPEN: {
    label: "Sắp mở đăng ký",
    dotClass: "bg-[var(--status-notopen-fg)]",
    className:
      "border-[var(--status-notopen-border)] bg-[var(--status-notopen-bg)] text-[var(--status-notopen-fg)]",
  },
  SOLD_OUT: {
    label: "Đã đủ suất",
    dotClass: "bg-[var(--status-soldout-fg)]",
    className:
      "border-[var(--status-soldout-border)] bg-[var(--status-soldout-bg)] text-[var(--status-soldout-fg)]",
  },
  CLOSED: {
    label: "Đang đóng đăng ký",
    dotClass: "bg-[var(--status-closed-fg)]",
    className:
      "border-[var(--status-closed-border)] bg-[var(--status-closed-bg)] text-[var(--status-closed-fg)]",
  },
};

const EVENT_STATUS_CONFIG: Record<
  MockEventStatus,
  { label: string; className: string }
> = {
  DRAFT: {
    label: "Draft",
    className: "border-border bg-muted text-muted-foreground",
  },
  PUBLISHED: {
    label: "Published",
    className:
      "border-[var(--status-notopen-border)] bg-[var(--status-notopen-bg)] text-[var(--status-notopen-fg)]",
  },
  ARCHIVED: {
    label: "Archived",
    className:
      "border-[var(--status-closed-border)] bg-[var(--status-closed-bg)] text-[var(--status-closed-fg)]",
  },
};

const RUNNER_STATUS_CONFIG: Record<
  MockRegistrationStatus,
  { label: string; className: string }
> = {
  CONFIRMED: {
    label: "Confirmed",
    className:
      "border-[var(--status-open-border)] bg-[var(--status-open-bg)] text-[var(--status-open-fg)]",
  },
  CANCELLED: {
    label: "Cancelled",
    className:
      "border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] text-[var(--status-cancelled-fg)]",
  },
};

export function RegistrationStatusBadge({
  availability,
  className,
}: {
  availability: MockRegistrationAvailability;
  className?: string;
}) {
  const cfg = AVAILABILITY_CONFIG[availability];
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide",
        cfg.className,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", cfg.dotClass)}
      />
      {cfg.label}
    </Badge>
  );
}

export function EventStatusBadge({
  status,
  className,
}: {
  status: MockEventStatus;
  className?: string;
}) {
  const cfg = EVENT_STATUS_CONFIG[status];
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider",
        cfg.className,
        className,
      )}
    >
      {cfg.label}
    </Badge>
  );
}

export function RunnerStatusBadge({
  status,
  className,
}: {
  status: MockRegistrationStatus;
  className?: string;
}) {
  const cfg = RUNNER_STATUS_CONFIG[status];
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider",
        cfg.className,
        className,
      )}
    >
      {cfg.label}
    </Badge>
  );
}

