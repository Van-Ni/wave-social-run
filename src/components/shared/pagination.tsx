"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  onPageChange,
  className,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotal);

  const windowStart = Math.max(1, Math.min(safePage - 2, safeTotal - 4));
  const windowEnd = Math.min(safeTotal, windowStart + 4);
  const visiblePages = Array.from(
    { length: windowEnd - windowStart + 1 },
    (_, index) => windowStart + index,
  );

  return (
    <nav
      aria-label="Phân trang"
      className={cn(
        "flex flex-col items-center justify-between gap-3 sm:flex-row",
        className,
      )}
    >
      <p className="font-mono-tabular text-xs text-muted-foreground">
        Trang {safePage} / {safeTotal}
        {typeof totalItems === "number" ? ` · ${totalItems} mục` : ""}
      </p>

      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange?.(safePage - 1)}
          aria-label="Trang trước"
        >
          <ChevronLeft className="size-4" />
          <span className="hidden sm:inline">Trước</span>
        </Button>

        <div className="flex items-center gap-1">
          {visiblePages.map((item) => (
            <Button
              key={item}
              type="button"
              variant={item === safePage ? "default" : "outline"}
              size="icon-sm"
              aria-current={item === safePage ? "page" : undefined}
              onClick={() => onPageChange?.(item)}
              className="font-mono-tabular text-xs"
            >
              {item}
            </Button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={safePage >= safeTotal}
          onClick={() => onPageChange?.(safePage + 1)}
          aria-label="Trang tiếp"
        >
          <span className="hidden sm:inline">Sau</span>
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}

