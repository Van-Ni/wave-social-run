import { Progress } from "@/components/ui/progress";
import type { MockRegistrationAvailability } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

interface RegistrationProgressProps {
  registered: number;
  capacity: number;
  availability?: MockRegistrationAvailability;
  compact?: boolean;
  onDark?: boolean;
  className?: string;
}

export function RegistrationProgress({
  registered,
  capacity,
  availability = "OPEN",
  compact = false,
  onDark = false,
  className,
}: RegistrationProgressProps) {
  const safeCapacity = Math.max(1, capacity);
  const remaining = Math.max(0, capacity - registered);
  const percentage = Math.min(100, Math.round((registered / safeCapacity) * 100));

  const indicatorTone = onDark
    ? "[&_[data-slot=progress-indicator]]:bg-white"
    : availability === "SOLD_OUT"
      ? "[&_[data-slot=progress-indicator]]:bg-amber-600"
      : availability === "CLOSED"
        ? "[&_[data-slot=progress-indicator]]:bg-slate-500"
        : "[&_[data-slot=progress-indicator]]:bg-primary";

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span
          className={cn(
            "font-mono-tabular font-semibold",
            onDark ? "text-white" : "text-foreground",
          )}
        >
          {registered} / {capacity} runners
        </span>
        <span
          className={cn(
            "font-mono-tabular font-medium",
            onDark ? "text-white/80" : "text-muted-foreground",
          )}
        >
          {remaining > 0 ? `Còn ${remaining} suất` : "0 suất còn lại"} ·{" "}
          {percentage}%
        </span>
      </div>

      <Progress
        value={percentage}
        aria-label={`Tiến độ đăng ký ${registered} trên ${capacity} suất`}
        className={cn(
          compact ? "h-1.5" : "h-2",
          onDark ? "bg-white/25" : "bg-muted",
          indicatorTone,
        )}
      />
    </div>
  );
}

