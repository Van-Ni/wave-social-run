"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  Mail,
  RefreshCw,
  RotateCcw,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import {
  EmptyState,
  ErrorState,
  TableSkeletonState,
} from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatVietnamDateTime, formatVietnamTimeInput } from "@/lib/date";
import { cn } from "@/lib/utils";
import type {
  AdminRegistrationCheckInFilter,
  AdminRegistrationSortBy,
} from "@/lib/validations/registration.schema";
import type {
  AdminRegistrationRowDto,
  PaginatedAdminRegistrationsDto,
  SetAdminRegistrationCheckInResult,
} from "@/services/registration.service";

interface AdminCheckInManagerProps {
  initialData: PaginatedAdminRegistrationsDto;
}

type CheckInSortValue = "fullName:asc" | "checkedInAt:desc" | "createdAt:desc";

const DEFAULT_SORT: CheckInSortValue = "fullName:asc";
const PAGE_SIZE = 50;

function parseSortValue(value: CheckInSortValue): {
  sortBy: AdminRegistrationSortBy;
  sortOrder: "asc" | "desc";
} {
  const [sortBy, sortOrder] = value.split(":") as [
    AdminRegistrationSortBy,
    "asc" | "desc",
  ];
  return { sortBy, sortOrder };
}

export function AdminCheckInManager({ initialData }: AdminCheckInManagerProps) {
  const router = useRouter();

  const [data, setData] = useState<PaginatedAdminRegistrationsDto>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [checkInFilter, setCheckInFilter] =
    useState<AdminRegistrationCheckInFilter>("ALL");
  const [sortOption, setSortOption] = useState<CheckInSortValue>(DEFAULT_SORT);
  const [page, setPage] = useState(1);

  // Track per-runner in-flight check-in toggles so multiple runners can be ticked rapidly
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const isFirstMount = useRef(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  // Show up to 3 concise preview fields (prioritizing phone & choice fields like distance/pace)
  const previewFields = useMemo(() => {
    const prioritized = [
      ...data.customFields.filter((f) => f.type === "phone"),
      ...data.customFields.filter(
        (f) => f.type === "radio" || f.type === "select",
      ),
      ...data.customFields.filter(
        (f) => f.type !== "phone" && f.type !== "radio" && f.type !== "select",
      ),
    ];
    return prioritized.slice(0, 3);
  }, [data.customFields]);

  const fetchRunners = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { sortBy, sortOrder } = parseSortValue(sortOption);
      const params = new URLSearchParams();
      params.set("status", "CONFIRMED");
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (checkInFilter !== "ALL") params.set("checkIn", checkInFilter);
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
      params.set("page", String(page));
      params.set("pageSize", String(PAGE_SIZE));

      const res = await fetch(
        `/api/admin/events/${initialData.event.id}/registrations?${params.toString()}`,
        { cache: "no-store" },
      );

      if (res.status === 401) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }

      const payload = (await res.json().catch(() => ({}))) as {
        data?: {
          event: PaginatedAdminRegistrationsDto["event"];
          customFields: PaginatedAdminRegistrationsDto["customFields"];
          items: PaginatedAdminRegistrationsDto["items"];
        };
        meta?: PaginatedAdminRegistrationsDto["meta"];
        error?: { message?: string };
      };

      if (!res.ok || !payload.data || !payload.meta) {
        setError(
          payload.error?.message ?? "Không thể tải danh sách check-in lúc này.",
        );
        return;
      }

      setData({
        event: payload.data.event,
        customFields: payload.data.customFields,
        items: payload.data.items,
        meta: payload.meta,
      });
    } catch {
      setError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, [
    checkInFilter,
    debouncedSearch,
    initialData.event.id,
    page,
    router,
    sortOption,
  ]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchRunners();
  }, [fetchRunners]);

  const handleToggleCheckIn = useCallback(
    async (row: AdminRegistrationRowDto, nextCheckedIn: boolean) => {
      if (pendingIds[row.id]) return;

      setPendingIds((prev) => ({ ...prev, [row.id]: true }));
      try {
        const res = await fetch(
          `/api/admin/events/${data.event.id}/registrations/${row.id}/checkin`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ checkedIn: nextCheckedIn }),
          },
        );

        if (res.status === 401) {
          router.replace("/admin/login");
          router.refresh();
          return;
        }

        const payload = (await res.json().catch(() => ({}))) as {
          data?: SetAdminRegistrationCheckInResult;
          error?: { message?: string };
        };

        if (!res.ok || !payload.data) {
          toast.error(
            payload.error?.message ?? "Không thể cập nhật trạng thái check-in.",
          );
          return;
        }

        const updatedReg = payload.data.registration;
        const updatedEvent = payload.data.event;

        setData((prev) => ({
          ...prev,
          event: updatedEvent,
          items: prev.items.map((item) =>
            item.id === updatedReg.id
              ? {
                  ...item,
                  checkedIn: updatedReg.checkedIn,
                  checkedInAt: updatedReg.checkedInAt,
                  updatedAt: updatedReg.updatedAt,
                }
              : item,
          ),
        }));

        if (updatedReg.checkedIn) {
          const timeLabel = updatedReg.checkedInAt
            ? formatVietnamTimeInput(updatedReg.checkedInAt)
            : "";
          toast.success(
            `Đã check-in: ${row.fullName}${timeLabel ? ` (${timeLabel})` : ""}`,
          );
        } else {
          toast.info(`Đã bỏ check-in: ${row.fullName}`);
        }
      } catch {
        toast.error("Lỗi kết nối máy chủ khi cập nhật check-in.");
      } finally {
        setPendingIds((prev) => {
          const next = { ...prev };
          delete next[row.id];
          return next;
        });
      }
    },
    [data.event.id, pendingIds, router],
  );

  const confirmedCount = data.event.confirmedCount;
  const checkedInCount = data.event.checkedInCount;
  const notCheckedInCount = Math.max(0, confirmedCount - checkedInCount);
  const checkInPercentage =
    confirmedCount > 0
      ? Math.min(100, Math.round((checkedInCount / confirmedCount) * 100))
      : 0;

  const hasActiveFilters =
    search.trim().length > 0 ||
    checkInFilter !== "ALL" ||
    sortOption !== DEFAULT_SORT;

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setCheckInFilter("ALL");
    setSortOption(DEFAULT_SORT);
    setPage(1);
  }

  return (
    <div className="space-y-5">
      {/* Race-Day Live Check-in Progress Summary */}
      <Card className="gap-0 border border-border bg-card py-0 shadow-none">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                <ClipboardCheck className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Tiến độ Check-in ngày chạy
                </p>
                <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                  <span className="font-mono-tabular text-2xl font-bold text-foreground sm:text-3xl">
                    {checkedInCount} / {confirmedCount}
                  </span>
                  <span className="font-mono-tabular text-sm font-semibold text-emerald-700">
                    ({checkInPercentage}%)
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="font-mono-tabular border-emerald-200 bg-emerald-50 text-emerald-800"
              >
                Đã đến: {checkedInCount}
              </Badge>
              <Badge
                variant="outline"
                className="font-mono-tabular border-border bg-muted/60 text-muted-foreground"
              >
                Chưa đến: {notCheckedInCount}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => void fetchRunners()}
              >
                <RefreshCw
                  className={cn("size-3.5", loading && "animate-spin")}
                  aria-hidden="true"
                />
                Làm mới
              </Button>
            </div>
          </div>

          {/* Visual Check-in Bar */}
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500 ease-out"
              style={{ width: `${checkInPercentage}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Search + Quick Filter Pills + Sort */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Tìm nhanh theo họ tên hoặc email runner..."
            ariaLabel="Tìm kiếm runner để check-in"
            className="w-full md:max-w-md"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={sortOption}
              onValueChange={(value) => {
                setSortOption(value as CheckInSortValue);
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Sắp xếp danh sách check-in"
                className="h-10 w-full sm:w-52"
              >
                <SelectValue placeholder="Sắp xếp" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fullName:asc">Họ tên A → Z</SelectItem>
                <SelectItem value="checkedInAt:desc">
                  Check-in gần nhất
                </SelectItem>
                <SelectItem value="createdAt:desc">Đăng ký mới nhất</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Đặt lại
              </Button>
            ) : null}
          </div>
        </div>

        {/* 1-Tap Filter Segmented Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <div
            role="tablist"
            aria-label="Lọc theo trạng thái check-in"
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                {
                  key: "ALL",
                  label: "Tất cả",
                  count: confirmedCount,
                },
                {
                  key: "NOT_CHECKED_IN",
                  label: "Chưa check-in",
                  count: notCheckedInCount,
                },
                {
                  key: "CHECKED_IN",
                  label: "Đã check-in",
                  count: checkedInCount,
                },
              ] as const
            ).map((tab) => {
              const isSelected = checkInFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setCheckInFilter(tab.key);
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-xs"
                      : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "font-mono-tabular rounded-full px-1.5 py-0.5 text-[11px]",
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-muted text-foreground",
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="font-mono-tabular text-xs text-muted-foreground">
            Hiển thị{" "}
            <strong className="text-foreground">{data.meta.total}</strong>{" "}
            runner hợp lệ
          </span>
        </div>
      </div>

      {/* Runner Check-in List */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {loading ? (
          <div className="p-4">
            <TableSkeletonState rows={6} className="border-0 p-0" />
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState
              title="Không thể tải danh sách check-in"
              description={error}
              onRetry={() => void fetchRunners()}
            />
          </div>
        ) : data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="size-5" aria-hidden="true" />}
              title={
                hasActiveFilters
                  ? "Không tìm thấy runner phù hợp"
                  : "Chưa có runner CONFIRMED để check-in"
              }
              description={
                hasActiveFilters
                  ? "Thử nhập lại từ khóa tìm kiếm hoặc chuyển sang tab Tất cả."
                  : "Danh sách check-in chỉ hiển thị các runner có trạng thái CONFIRMED."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetFilters}
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Xem tất cả runner
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-border" aria-label="Danh sách check-in runner">
            {data.items.map((row) => {
              const isBusy = Boolean(pendingIds[row.id]);
              const isChecked = row.checkedIn;
              const checkInTimeShort = row.checkedInAt
                ? formatVietnamTimeInput(row.checkedInAt)
                : null;
              const checkInFullTitle = row.checkedInAt
                ? `Check-in lúc ${formatVietnamDateTime(row.checkedInAt)}`
                : undefined;

              return (
                <li
                  key={row.id}
                  className={cn(
                    "flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5",
                    isChecked
                      ? "bg-emerald-50/55 hover:bg-emerald-50/80"
                      : "bg-card hover:bg-muted/35",
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    {/* Large touch-friendly tick checkbox button */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      aria-label={
                        isChecked
                          ? `Bỏ check-in cho ${row.fullName}`
                          : `Đánh dấu check-in cho ${row.fullName}`
                      }
                      disabled={isBusy}
                      onClick={() => void handleToggleCheckIn(row, !isChecked)}
                      className={cn(
                        "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                        isChecked
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-xs hover:border-emerald-700 hover:bg-emerald-700"
                          : "border-input bg-background text-transparent hover:border-primary hover:bg-primary/5",
                      )}
                    >
                      {isBusy ? (
                        <Loader2
                          className={cn(
                            "size-5 animate-spin",
                            isChecked ? "text-white" : "text-primary",
                          )}
                          aria-hidden="true"
                        />
                      ) : (
                        <Check
                          className="size-5 stroke-[2.75]"
                          aria-hidden="true"
                        />
                      )}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular text-xs font-semibold text-muted-foreground">
                          #{row.rowNumber}
                        </span>
                        <p className="truncate text-sm font-bold text-foreground sm:text-base">
                          {row.fullName}
                        </p>
                        {isChecked ? (
                          <span
                            title={checkInFullTitle}
                            className="font-mono-tabular inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100/80 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                          >
                            <CheckCircle2
                              className="size-3"
                              aria-hidden="true"
                            />
                            Đã check-in
                            {checkInTimeShort ? ` · ${checkInTimeShort}` : ""}
                          </span>
                        ) : null}
                      </div>

                      <p className="font-mono-tabular flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                        <Mail className="size-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{row.email}</span>
                      </p>

                      {previewFields.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {previewFields.map((field) => {
                            const val = row.formattedAnswers[field.id];
                            if (!val) return null;
                            return (
                              <span
                                key={field.id}
                                className="inline-flex max-w-60 items-center gap-1 truncate rounded-md border border-border/80 bg-background/80 px-2 py-0.5 text-[11px] text-foreground/85"
                                title={`${field.label}: ${val}`}
                              >
                                <span className="text-muted-foreground">
                                  {field.label}:
                                </span>
                                <span
                                  className={cn(
                                    "truncate font-medium",
                                    field.type === "phone" &&
                                      "font-mono-tabular",
                                  )}
                                >
                                  {val}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Right Quick Action Button */}
                  <div className="flex shrink-0 items-center justify-end gap-2 pl-13 sm:pl-0">
                    {isChecked ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleToggleCheckIn(row, false)}
                        className="h-9 border-emerald-300 bg-white text-emerald-800 hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive"
                      >
                        {isBusy ? (
                          <Loader2
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Clock className="size-3.5" aria-hidden="true" />
                        )}
                        Bỏ check-in
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleToggleCheckIn(row, true)}
                        className="h-9 min-w-28"
                      >
                        {isBusy ? (
                          <Loader2
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Check className="size-4" aria-hidden="true" />
                        )}
                        Check-in
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {data.meta.total > 0 ? (
          <div className="border-t border-border bg-muted/20 px-4 py-3">
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              totalItems={data.meta.total}
              onPageChange={setPage}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

