import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: ReactNode;
  accent?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  helper,
  icon,
  accent = false,
  className,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        "gap-0 border py-0 shadow-none transition-colors duration-200 hover:border-foreground/25",
        accent && "border-[var(--wave-tide-border)] bg-[var(--wave-tide-soft)]/50 hover:border-primary/40",
        className,
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          {icon ? (
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-md border",
                accent
                  ? "border-[var(--wave-tide-border)] bg-white text-primary"
                  : "border-border bg-muted text-foreground",
              )}
            >
              {icon}
            </span>
          ) : null}
        </div>
        <p className="font-mono-tabular mt-3 text-3xl font-bold tracking-tight text-foreground">
          {value}
        </p>
        {helper ? (
          <p className="mt-1.5 text-xs text-muted-foreground">{helper}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

