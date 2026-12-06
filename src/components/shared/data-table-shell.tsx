import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DataTableShellProps {
  toolbar?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function DataTableShell({
  toolbar,
  children,
  footer,
  className,
}: DataTableShellProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-card",
        className,
      )}
    >
      {toolbar ? (
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          {toolbar}
        </div>
      ) : null}

      <div className="w-full overflow-x-auto">{children}</div>

      {footer ? (
        <div className="border-t border-border px-4 py-3">{footer}</div>
      ) : null}
    </div>
  );
}

