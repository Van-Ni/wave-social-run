"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Columns3,
  Download,
  Eye,
  Filter,
  Loader2,
  Mail,
  RotateCcw,
  Ticket,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { AdminRegistrationDetailSkeleton } from "@/components/admin/admin-skeletons";
import { ConfirmationDialog } from "@/components/shared/confirmation-dialog";
import { DataTableShell } from "@/components/shared/data-table-shell";
import { Pagination } from "@/components/shared/pagination";
import { RegistrationProgress } from "@/components/shared/registration-progress";
import {
  RegistrationStatusBadge,
  RunnerStatusBadge,
} from "@/components/shared/registration-status-badge";
import { SearchInput } from "@/components/shared/search-input";
import { StatCard } from "@/components/shared/stat-card";
import {
  EmptyState,
  ErrorState,
  TableSkeletonState,
} from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  findDefaultPhoneFieldId,
  getAllColumnKeys,
  getColumnStorageKey,
  getDefaultVisibleColumnKeys,
  isSameColumnSelection,
  sanitizeVisibleColumnKeys,
  SYSTEM_REGISTRATION_COLUMNS,
  toCustomColumnKey,
} from "@/lib/admin-registration-columns";
import { formatVietnamDateTime, formatVietnamTimeInput } from "@/lib/date";
import { isChoiceFormField } from "@/lib/form-schema";
import { cn } from "@/lib/utils";
import type {
  AdminRegistrationCheckInFilter,
  AdminRegistrationSortBy,
  AdminRegistrationStatusFilter,
} from "@/lib/validations/registration.schema";
import type {
  AdminRegistrationDetailDto,
  AdminRegistrationRowDto,
  CancelAdminRegistrationResult,
  PaginatedAdminRegistrationsDto,
  SetAdminRegistrationCheckInResult,
} from "@/services/registration.service";

interface AdminRegistrationsManagerProps {
  initialData: PaginatedAdminRegistrationsDto;
}

type SortOptionValue =
  | "createdAt:desc"
  | "createdAt:asc"
  | "fullName:asc"
  | "fullName:desc"
  | "email:asc"
  | "status:asc"
  | "checkedInAt:desc";

const DEFAULT_SORT: SortOptionValue = "createdAt:desc";
const PAGE_SIZE = 20;

function parseSortValue(value: SortOptionValue): {
  sortBy: AdminRegistrationSortBy;
  sortOrder: "asc" | "desc";
} {
  const [sortBy, sortOrder] = value.split(":") as [
    AdminRegistrationSortBy,
    "asc" | "desc",
  ];
  return { sortBy, sortOrder };
}

function extractFilenameFromDisposition(
  headerValue: string | null,
  fallbackSlug: string,
): string {
  if (headerValue) {
    const match = /filename="?([^";\n]+)"?/i.exec(headerValue);
    if (match?.[1]) {
      return match[1];
    }
  }
  return `WAVE_${fallbackSlug}.xlsx`;
}

export function AdminRegistrationsManager({
  initialData,
}: AdminRegistrationsManagerProps) {
  const router = useRouter();

  const [data, setData] = useState<PaginatedAdminRegistrationsDto>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters & search state
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<AdminRegistrationStatusFilter>("ALL");
  const [checkInFilter, setCheckInFilter] =
    useState<AdminRegistrationCheckInFilter>("ALL");
  const [choiceFilters, setChoiceFilters] = useState<Record<string, string>>(
    {},
  );
  const [otherFieldId, setOtherFieldId] = useState<string>("");
  const [otherFieldValue, setOtherFieldValue] = useState<string>("");
  const [debouncedOtherValue, setDebouncedOtherValue] = useState<string>("");
  const [sortOption, setSortOption] = useState<SortOptionValue>(DEFAULT_SORT);
  const [page, setPage] = useState(1);

  // Export & action state
  const [exporting, setExporting] = useState(false);
  const [checkInPendingIds, setCheckInPendingIds] = useState<
    Record<string, boolean>
  >({});
  const [cancelTarget, setCancelTarget] =
    useState<AdminRegistrationRowDto | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Registration detail dialog state
  const [detailRow, setDetailRow] = useState<AdminRegistrationRowDto | null>(
    null,
  );
  const [detailData, setDetailData] =
    useState<AdminRegistrationDetailDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Table column visibility state (persisted per event in localStorage)
  const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[]>(() =>
    getDefaultVisibleColumnKeys(initialData.customFields),
  );

  const isFirstMount = useRef(true);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(
        getColumnStorageKey(initialData.event.id),
      );
      if (!raw) {
        setVisibleColumnKeys(
          getDefaultVisibleColumnKeys(initialData.customFields),
        );
        return;
      }
      const parsed: unknown = JSON.parse(raw);
      setVisibleColumnKeys(
        sanitizeVisibleColumnKeys(parsed, initialData.customFields),
      );
    } catch {
      setVisibleColumnKeys(
        getDefaultVisibleColumnKeys(initialData.customFields),
      );
    }
  }, [initialData.event.id, initialData.customFields]);

  const defaultColumnKeys = useMemo(
    () => getDefaultVisibleColumnKeys(data.customFields),
    [data.customFields],
  );

  const allColumnKeys = useMemo(
    () => getAllColumnKeys(data.customFields),
    [data.customFields],
  );

  const defaultPhoneFieldId = useMemo(
    () => findDefaultPhoneFieldId(data.customFields),
    [data.customFields],
  );

  const validVisibleColumnKeys = useMemo(
    () => sanitizeVisibleColumnKeys(visibleColumnKeys, data.customFields),
    [visibleColumnKeys, data.customFields],
  );

  const visibleColumnSet = useMemo(
    () => new Set(validVisibleColumnKeys),
    [validVisibleColumnKeys],
  );

  const visibleCustomFields = useMemo(
    () =>
      data.customFields.filter((field) =>
        visibleColumnSet.has(toCustomColumnKey(field.id)),
      ),
    [data.customFields, visibleColumnSet],
  );

  const isDefaultColumns = useMemo(
    () => isSameColumnSelection(validVisibleColumnKeys, defaultColumnKeys),
    [validVisibleColumnKeys, defaultColumnKeys],
  );

  const isAllColumnsVisible =
    validVisibleColumnKeys.length === allColumnKeys.length;

  const persistColumnKeys = useCallback(
    (nextKeys: string[] | null) => {
      const storageKey = getColumnStorageKey(data.event.id);
      try {
        if (nextKeys === null) {
          window.localStorage.removeItem(storageKey);
        } else {
          window.localStorage.setItem(storageKey, JSON.stringify(nextKeys));
        }
      } catch {
        // Ignore storage quota or private browsing restrictions
      }
    },
    [data.event.id],
  );

  function handleToggleColumn(columnKey: string, checked: boolean) {
    const nextKeys = checked
      ? Array.from(new Set([...validVisibleColumnKeys, columnKey]))
      : validVisibleColumnKeys.filter((key) => key !== columnKey);

    if (nextKeys.length === 0) {
      toast.info("Cần giữ lại ít nhất 1 cột hiển thị.");
      return;
    }

    setVisibleColumnKeys(nextKeys);
    persistColumnKeys(
      isSameColumnSelection(nextKeys, defaultColumnKeys) ? null : nextKeys,
    );
  }

  function handleResetColumns() {
    setVisibleColumnKeys(defaultColumnKeys);
    persistColumnKeys(null);
  }

  function handleShowAllColumns() {
    setVisibleColumnKeys(allColumnKeys);
    persistColumnKeys(
      isSameColumnSelection(allColumnKeys, defaultColumnKeys)
        ? null
        : allColumnKeys,
    );
  }

  const choiceFields = useMemo(
    () => data.customFields.filter((field) => isChoiceFormField(field)),
    [data.customFields],
  );

  const nonChoiceFields = useMemo(
    () => data.customFields.filter((field) => !isChoiceFormField(field)),
    [data.customFields],
  );

  // Debounce search & text answer filter
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedOtherValue(otherFieldValue.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [otherFieldValue]);

  const activeAnswerFilters = useMemo(() => {
    const merged: Record<string, string> = {};
    for (const [fieldId, val] of Object.entries(choiceFilters)) {
      if (val && val !== "ALL") {
        merged[fieldId] = val;
      }
    }
    if (otherFieldId && debouncedOtherValue) {
      merged[otherFieldId] = debouncedOtherValue;
    }
    return merged;
  }, [choiceFilters, otherFieldId, debouncedOtherValue]);

  const buildFilterQueryParams = useCallback(
    (includePagination: boolean) => {
      const { sortBy, sortOrder } = parseSortValue(sortOption);
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (checkInFilter !== "ALL") params.set("checkIn", checkInFilter);
      for (const [fieldId, val] of Object.entries(activeAnswerFilters)) {
        params.set(`answer[${fieldId}]`, val);
      }
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
      if (includePagination) {
        params.set("page", String(page));
        params.set("pageSize", String(PAGE_SIZE));
      }
      return params;
    },
    [
      debouncedSearch,
      statusFilter,
      checkInFilter,
      activeAnswerFilters,
      sortOption,
      page,
    ],
  );

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = buildFilterQueryParams(true);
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
          payload.error?.message ?? "Không thể tải danh sách runner lúc này.",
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
  }, [buildFilterQueryParams, initialData.event.id, router]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchRegistrations();
  }, [fetchRegistrations]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "ALL" ||
    checkInFilter !== "ALL" ||
    Object.values(choiceFilters).some((v) => v && v !== "ALL") ||
    (otherFieldId.length > 0 && otherFieldValue.trim().length > 0) ||
    sortOption !== DEFAULT_SORT;

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setCheckInFilter("ALL");
    setChoiceFilters({});
    setOtherFieldId("");
    setOtherFieldValue("");
    setDebouncedOtherValue("");
    setSortOption(DEFAULT_SORT);
    setPage(1);
  }

  async function handleExportExcel() {
    setExporting(true);
    try {
      const params = buildFilterQueryParams(false);
      const res = await fetch(
        `/api/admin/events/${data.event.id}/registrations/export?${params.toString()}`,
        { method: "GET", cache: "no-store" },
      );

      if (res.status === 401) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        toast.error(
          errPayload.error?.message ?? "Không thể xuất file Excel lúc này.",
        );
        return;
      }

      const blob = await res.blob();
      const filename = extractFilenameFromDisposition(
        res.headers.get("Content-Disposition"),
        data.event.slug,
      );

      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Đã tải xuống ${filename}`);
    } catch {
      toast.error("Lỗi kết nối khi xuất Excel. Vui lòng thử lại.");
    } finally {
      setExporting(false);
    }
  }

  async function handleOpenDetail(row: AdminRegistrationRowDto) {
    setDetailRow(row);
    setDetailData(null);
    setDetailLoading(true);

    try {
      const res = await fetch(
        `/api/admin/events/${data.event.id}/registrations/${row.id}`,
        { cache: "no-store" },
      );

      if (res.status === 401) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }

      const payload = (await res.json().catch(() => ({}))) as {
        data?: { registration?: AdminRegistrationDetailDto };
        error?: { message?: string };
      };

      if (res.ok && payload.data?.registration) {
        setDetailData(payload.data.registration);
      }
    } catch {
      // Keep fallback row display cleanly if network refresh fails
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);

    try {
      const res = await fetch(
        `/api/admin/events/${data.event.id}/registrations/${cancelTarget.id}/cancel`,
        { method: "PATCH" },
      );

      if (res.status === 401) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }

      const payload = (await res.json().catch(() => ({}))) as {
        data?: CancelAdminRegistrationResult;
        error?: { message?: string };
      };

      if (!res.ok || !payload.data) {
        toast.error(
          payload.error?.message ?? "Không thể hủy đăng ký lúc này.",
        );
        return;
      }

      toast.success(
        `Đã chuyển đăng ký của "${cancelTarget.fullName}" sang CANCELLED.`,
      );

      // Keep detail dialog in sync if currently viewing the cancelled runner
      if (detailRow?.id === cancelTarget.id) {
        setDetailRow((prev) =>
          prev
            ? { ...prev, status: "CANCELLED", checkedIn: false, checkedInAt: null }
            : null,
        );
        setDetailData((prev) =>
          prev
            ? { ...prev, status: "CANCELLED", checkedIn: false, checkedInAt: null }
            : null,
        );
      }

      setCancelTarget(null);
      await fetchRegistrations();
      router.refresh();
    } catch {
      toast.error("Không thể kết nối đến máy chủ.");
    } finally {
      setCancelling(false);
    }
  }

  async function handleToggleCheckIn(
    row: AdminRegistrationRowDto,
    nextCheckedIn: boolean,
  ) {
    if (checkInPendingIds[row.id] || row.status !== "CONFIRMED") return;

    setCheckInPendingIds((prev) => ({ ...prev, [row.id]: true }));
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
          payload.error?.message ?? "Không thể cập nhật check-in lúc này.",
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

      if (detailRow?.id === updatedReg.id) {
        setDetailRow((prev) =>
          prev
            ? {
                ...prev,
                checkedIn: updatedReg.checkedIn,
                checkedInAt: updatedReg.checkedInAt,
              }
            : null,
        );
        setDetailData((prev) =>
          prev
            ? {
                ...prev,
                checkedIn: updatedReg.checkedIn,
                checkedInAt: updatedReg.checkedInAt,
              }
            : null,
        );
      }

      if (updatedReg.checkedIn) {
        toast.success(`Đã check-in cho "${row.fullName}".`);
      } else {
        toast.info(`Đã bỏ check-in cho "${row.fullName}".`);
      }
    } catch {
      toast.error("Không thể kết nối đến máy chủ.");
    } finally {
      setCheckInPendingIds((prev) => {
        const next = { ...prev };
        delete next[row.id];
        return next;
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* Live Slot & Check-in Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Tổng số suất"
          value={data.event.capacity}
          helper="Giới hạn runner tối đa"
          icon={<Ticket className="size-4" />}
        />
        <StatCard
          label="Đã xác nhận"
          value={data.event.confirmedCount}
          helper="Trạng thái CONFIRMED"
          icon={<UserCheck className="size-4" />}
          accent
        />
        <StatCard
          label="Đã check-in"
          value={`${data.event.checkedInCount} / ${data.event.confirmedCount}`}
          helper={
            data.event.confirmedCount > 0
              ? `${Math.round((data.event.checkedInCount / data.event.confirmedCount) * 100)}% runner đã đến`
              : "Chưa có runner xác nhận"
          }
          icon={<ClipboardCheck className="size-4" />}
        />
        <StatCard
          label="Suất còn lại"
          value={data.event.remainingSlots}
          helper="Cập nhật ngay khi có hủy suất"
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="Đã hủy"
          value={data.event.cancelledCount}
          helper="Lưu lịch sử, không tính suất"
          icon={<UserX className="size-4" />}
        />
      </div>

      {/* Registration Progress & Status */}
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <RegistrationStatusBadge
              availability={data.event.registrationAvailability}
            />
            <span className="font-mono-tabular text-xs text-muted-foreground">
              · Công tắc mở đăng ký:{" "}
              <strong className="text-foreground">
                {data.event.registrationEnabled ? "Đang bật" : "Đang tắt"}
              </strong>
            </span>
          </div>

          <Button
            type="button"
            size="sm"
            disabled={exporting}
            onClick={() => void handleExportExcel()}
          >
            {exporting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Đang tạo file Excel...
              </>
            ) : (
              <>
                <Download className="size-4" aria-hidden="true" />
                Xuất Excel (.xlsx)
              </>
            )}
          </Button>
        </div>

        <RegistrationProgress
          registered={data.event.confirmedCount}
          capacity={data.event.capacity}
          availability={data.event.registrationAvailability}
        />
      </div>

      {/* Runner Table with Search, Dynamic Filters, Sorting & Pagination */}
      <DataTableShell
        toolbar={
          <div className="w-full space-y-3">
            {/* Primary filter row: Search + Status + Sort + Columns + Reset */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-2.5">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Tìm theo họ tên hoặc email..."
                  ariaLabel="Tìm kiếm runner theo họ tên hoặc email"
                  className="w-full sm:w-72"
                />

                <Select
                  value={statusFilter}
                  onValueChange={(value) => {
                    setStatusFilter(value as AdminRegistrationStatusFilter);
                    setPage(1);
                  }}
                >
                  <SelectTrigger
                    aria-label="Lọc theo trạng thái đăng ký"
                    className="h-10 w-full sm:w-44"
                  >
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                    <SelectItem value="CONFIRMED">CONFIRMED</SelectItem>
                    <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={checkInFilter}
                  onValueChange={(value) => {
                    setCheckInFilter(value as AdminRegistrationCheckInFilter);
                    setPage(1);
                  }}
                >
                  <SelectTrigger
                    aria-label="Lọc theo trạng thái check-in"
                    className="h-10 w-full sm:w-44"
                  >
                    <SelectValue placeholder="Check-in" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Tất cả check-in</SelectItem>
                    <SelectItem value="CHECKED_IN">Đã check-in</SelectItem>
                    <SelectItem value="NOT_CHECKED_IN">
                      Chưa check-in
                    </SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={sortOption}
                  onValueChange={(value) => {
                    setSortOption(value as SortOptionValue);
                    setPage(1);
                  }}
                >
                  <SelectTrigger
                    aria-label="Sắp xếp danh sách runner"
                    className="h-10 w-full sm:w-48"
                  >
                    <SelectValue placeholder="Sắp xếp" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt:desc">
                      Mới đăng ký nhất
                    </SelectItem>
                    <SelectItem value="createdAt:asc">
                      Đăng ký sớm nhất
                    </SelectItem>
                    <SelectItem value="checkedInAt:desc">
                      Check-in gần nhất
                    </SelectItem>
                    <SelectItem value="fullName:asc">Họ tên A → Z</SelectItem>
                    <SelectItem value="fullName:desc">Họ tên Z → A</SelectItem>
                    <SelectItem value="email:asc">Email A → Z</SelectItem>
                    <SelectItem value="status:asc">Trạng thái</SelectItem>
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
                    Đặt lại bộ lọc
                  </Button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className={cn(
                        "h-10 gap-2",
                        !isDefaultColumns && "border-primary/50 text-primary",
                      )}
                    >
                      <Columns3 className="size-4" aria-hidden="true" />
                      <span>Cột hiển thị</span>
                      <Badge
                        variant="secondary"
                        className="font-mono-tabular px-1.5 py-0 text-[10px]"
                      >
                        {validVisibleColumnKeys.length}/{allColumnKeys.length}
                      </Badge>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-80">
                    <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                      <DropdownMenuLabel className="p-0 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Cấu hình cột
                      </DropdownMenuLabel>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isDefaultColumns}
                          onClick={handleResetColumns}
                          className="h-6 px-2 text-[11px]"
                        >
                          Mặc định
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isAllColumnsVisible}
                          onClick={handleShowAllColumns}
                          className="h-6 px-2 text-[11px]"
                        >
                          Tất cả
                        </Button>
                      </div>
                    </div>

                    <DropdownMenuSeparator />

                    <DropdownMenuLabel className="text-[11px] font-semibold text-muted-foreground">
                      Cột hệ thống
                    </DropdownMenuLabel>
                    {SYSTEM_REGISTRATION_COLUMNS.map((col) => {
                      const checked = visibleColumnSet.has(col.key);
                      const isLastVisible =
                        checked && validVisibleColumnKeys.length === 1;
                      return (
                        <DropdownMenuCheckboxItem
                          key={col.key}
                          checked={checked}
                          disabled={isLastVisible}
                          onSelect={(event) => event.preventDefault()}
                          onCheckedChange={(nextChecked) =>
                            handleToggleColumn(col.key, nextChecked === true)
                          }
                        >
                          <span className="truncate">{col.label}</span>
                        </DropdownMenuCheckboxItem>
                      );
                    })}

                    {data.customFields.length > 0 ? (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                          <span>Câu hỏi form đăng ký</span>
                          <span className="font-mono-tabular font-normal">
                            {visibleCustomFields.length}/
                            {data.customFields.length}
                          </span>
                        </DropdownMenuLabel>
                        <div className="max-h-60 overflow-y-auto">
                          {data.customFields.map((field) => {
                            const colKey = toCustomColumnKey(field.id);
                            const checked = visibleColumnSet.has(colKey);
                            const isLastVisible =
                              checked && validVisibleColumnKeys.length === 1;
                            const isDefaultPhone =
                              field.id === defaultPhoneFieldId;
                            return (
                              <DropdownMenuCheckboxItem
                                key={colKey}
                                checked={checked}
                                disabled={isLastVisible}
                                onSelect={(event) => event.preventDefault()}
                                onCheckedChange={(nextChecked) =>
                                  handleToggleColumn(
                                    colKey,
                                    nextChecked === true,
                                  )
                                }
                                className="items-start py-2"
                              >
                                <span className="flex min-w-0 flex-1 items-start justify-between gap-2">
                                  <span
                                    className="line-clamp-2 text-xs leading-snug"
                                    title={field.label}
                                  >
                                    {field.label}
                                  </span>
                                  {isDefaultPhone ? (
                                    <Badge
                                      variant="secondary"
                                      className="mt-0.5 shrink-0 px-1.5 py-0 text-[10px]"
                                    >
                                      Mặc định
                                    </Badge>
                                  ) : null}
                                </span>
                              </DropdownMenuCheckboxItem>
                            );
                          })}
                        </div>
                      </>
                    ) : null}

                    <DropdownMenuSeparator />
                    <p className="px-2 py-1.5 text-[11px] leading-snug text-muted-foreground">
                      Chỉ thay đổi bảng hiển thị; xuất Excel (.xlsx) vẫn đầy đủ
                      tất cả cột.
                    </p>
                  </DropdownMenuContent>
                </DropdownMenu>

                <span className="font-mono-tabular whitespace-nowrap text-xs text-muted-foreground">
                  Khớp bộ lọc:{" "}
                  <strong className="text-foreground">{data.meta.total}</strong>{" "}
                  runner
                </span>
              </div>
            </div>

            {/* Secondary row: Dynamic Form Answer Filters */}
            {choiceFields.length > 0 || nonChoiceFields.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <Filter className="size-3.5" aria-hidden="true" />
                  Lọc theo câu hỏi:
                </span>

                {choiceFields.map((field) => (
                  <Select
                    key={field.id}
                    value={choiceFilters[field.id] ?? "ALL"}
                    onValueChange={(val) => {
                      setChoiceFilters((prev) => ({
                        ...prev,
                        [field.id]: val,
                      }));
                      setPage(1);
                    }}
                  >
                    <SelectTrigger
                      aria-label={`Lọc theo ${field.label}`}
                      className="h-9 w-full sm:w-48"
                    >
                      <SelectValue placeholder={field.label} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">
                        Tất cả · {field.label}
                      </SelectItem>
                      {field.options.map((opt) => (
                        <SelectItem key={opt.id} value={opt.id}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ))}

                {nonChoiceFields.length > 0 ? (
                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    <Select
                      value={otherFieldId || "NONE"}
                      onValueChange={(val) => {
                        if (val === "NONE") {
                          setOtherFieldId("");
                          setOtherFieldValue("");
                          setDebouncedOtherValue("");
                        } else {
                          setOtherFieldId(val);
                        }
                        setPage(1);
                      }}
                    >
                      <SelectTrigger
                        aria-label="Chọn câu hỏi khác để lọc"
                        className="h-9 w-full sm:w-48"
                      >
                        <SelectValue placeholder="Lọc câu hỏi khác..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">
                          Lọc câu hỏi khác...
                        </SelectItem>
                        {nonChoiceFields.map((field) => (
                          <SelectItem key={field.id} value={field.id}>
                            {field.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {otherFieldId ? (
                      <Input
                        type="text"
                        value={otherFieldValue}
                        onChange={(e) => setOtherFieldValue(e.target.value)}
                        placeholder="Nhập giá trị cần lọc..."
                        aria-label="Giá trị lọc cho câu hỏi đã chọn"
                        className="h-9 w-full text-xs sm:w-44"
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        }
        footer={
          data.meta.total > 0 ? (
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              totalItems={data.meta.total}
              onPageChange={setPage}
            />
          ) : undefined
        }
      >
        {loading ? (
          <div className="p-4">
            <TableSkeletonState rows={6} className="border-0 p-0" />
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState
              title="Không thể tải danh sách runner"
              description={error}
              onRetry={() => void fetchRegistrations()}
            />
          </div>
        ) : data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="size-5" aria-hidden="true" />}
              title={
                hasActiveFilters
                  ? "Không tìm thấy runner phù hợp"
                  : "Chưa có runner nào đăng ký sự kiện này"
              }
              description={
                hasActiveFilters
                  ? "Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc để xem toàn bộ danh sách."
                  : "Ngay khi runner gửi form đăng ký công khai, thông tin sẽ xuất hiện tại đây theo các cột câu hỏi động."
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
                    Đặt lại bộ lọc
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {visibleColumnSet.has("stt") ? (
                  <TableHead className="w-12 text-center">STT</TableHead>
                ) : null}
                {visibleColumnSet.has("checkIn") ? (
                  <TableHead className="w-28 whitespace-nowrap">
                    Check-in
                  </TableHead>
                ) : null}
                {visibleColumnSet.has("fullName") ? (
                  <TableHead className="min-w-44">Họ và tên</TableHead>
                ) : null}
                {visibleColumnSet.has("email") ? (
                  <TableHead className="min-w-48">Email</TableHead>
                ) : null}
                {visibleCustomFields.map((field) => (
                  <TableHead
                    key={field.id}
                    className="min-w-36 whitespace-nowrap"
                  >
                    {field.label}
                  </TableHead>
                ))}
                {visibleColumnSet.has("status") ? (
                  <TableHead className="whitespace-nowrap">
                    Trạng thái
                  </TableHead>
                ) : null}
                {visibleColumnSet.has("createdAt") ? (
                  <TableHead className="whitespace-nowrap">
                    Thời gian đăng ký
                  </TableHead>
                ) : null}
                {visibleColumnSet.has("actions") ? (
                  <TableHead className="whitespace-nowrap text-right">
                    Thao tác
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((row) => (
                <TableRow
                  key={row.id}
                  className={row.status === "CANCELLED" ? "opacity-70" : undefined}
                >
                  {visibleColumnSet.has("stt") ? (
                    <TableCell className="font-mono-tabular text-center text-xs font-semibold text-muted-foreground">
                      {row.rowNumber}
                    </TableCell>
                  ) : null}
                  {visibleColumnSet.has("checkIn") ? (
                    <TableCell>
                      {row.status === "CONFIRMED" ? (
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={row.checkedIn}
                          aria-label={
                            row.checkedIn
                              ? `Bỏ check-in cho ${row.fullName}`
                              : `Đánh dấu check-in cho ${row.fullName}`
                          }
                          title={
                            row.checkedInAt
                              ? `Check-in lúc ${formatVietnamDateTime(row.checkedInAt)}`
                              : "Bấm để check-in"
                          }
                          disabled={Boolean(checkInPendingIds[row.id])}
                          onClick={() =>
                            void handleToggleCheckIn(row, !row.checkedIn)
                          }
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                            row.checkedIn
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground",
                          )}
                        >
                          {checkInPendingIds[row.id] ? (
                            <Loader2
                              className="size-3 animate-spin"
                              aria-hidden="true"
                            />
                          ) : row.checkedIn ? (
                            <CheckCircle2
                              className="size-3 text-emerald-600"
                              aria-hidden="true"
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="size-3 rounded-xs border border-muted-foreground/50"
                            />
                          )}
                          <span className="font-mono-tabular whitespace-nowrap">
                            {row.checkedIn
                              ? row.checkedInAt
                                ? formatVietnamTimeInput(row.checkedInAt)
                                : "Đã đến"
                              : "Check-in"}
                          </span>
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground/60">
                          —
                        </span>
                      )}
                    </TableCell>
                  ) : null}
                  {visibleColumnSet.has("fullName") ? (
                    <TableCell className="font-semibold text-foreground">
                      <button
                        type="button"
                        onClick={() => void handleOpenDetail(row)}
                        className="text-left hover:text-primary hover:underline"
                      >
                        {row.fullName}
                      </button>
                    </TableCell>
                  ) : null}
                  {visibleColumnSet.has("email") ? (
                    <TableCell className="font-mono-tabular text-xs text-muted-foreground">
                      {row.email}
                    </TableCell>
                  ) : null}

                  {visibleCustomFields.map((field) => {
                    const display = row.formattedAnswers[field.id] ?? "";
                    return (
                      <TableCell
                        key={field.id}
                        className={
                          field.type === "phone" ||
                          field.type === "number" ||
                          field.type === "date"
                            ? "font-mono-tabular max-w-52 truncate text-xs"
                            : "max-w-56 truncate text-xs"
                        }
                        title={display || undefined}
                      >
                        {display || (
                          <span className="text-muted-foreground/60">—</span>
                        )}
                      </TableCell>
                    );
                  })}

                  {visibleColumnSet.has("status") ? (
                    <TableCell>
                      <RunnerStatusBadge status={row.status} />
                    </TableCell>
                  ) : null}
                  {visibleColumnSet.has("createdAt") ? (
                    <TableCell className="font-mono-tabular whitespace-nowrap text-xs text-muted-foreground">
                      {formatVietnamDateTime(row.createdAt)}
                    </TableCell>
                  ) : null}
                  {visibleColumnSet.has("actions") ? (
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          title="Xem chi tiết đăng ký"
                          aria-label={`Xem chi tiết ${row.fullName}`}
                          onClick={() => void handleOpenDetail(row)}
                        >
                          <Eye className="size-3.5" />
                        </Button>

                        {row.status === "CONFIRMED" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            title="Hủy đăng ký"
                            aria-label={`Hủy đăng ký của ${row.fullName}`}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setCancelTarget(row)}
                          >
                            <Ban className="size-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DataTableShell>

      {/* Registration Detail Modal */}
      <Dialog
        open={detailRow !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDetailRow(null);
            setDetailData(null);
          }
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="secondary"
                className="font-mono-tabular text-[11px]"
              >
                WAVE-{(detailRow?.id ?? "").slice(0, 8).toUpperCase()}
              </Badge>
              {detailRow ? (
                <RunnerStatusBadge
                  status={detailData?.status ?? detailRow.status}
                />
              ) : null}
              {detailRow &&
              (detailData?.status ?? detailRow.status) === "CONFIRMED" ? (
                (detailData?.checkedIn ?? detailRow.checkedIn) ? (
                  <Badge
                    variant="outline"
                    className="gap-1 border-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-800"
                  >
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    Đã check-in
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="text-[11px] text-muted-foreground"
                  >
                    Chưa check-in
                  </Badge>
                )
              ) : null}
            </div>
            <DialogTitle className="pt-1 text-lg font-bold">
              {detailData?.fullName ?? detailRow?.fullName}
            </DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-1 pt-0.5 text-xs text-muted-foreground">
                <p className="font-mono-tabular flex items-center gap-1.5">
                  <Mail className="size-3.5 shrink-0 text-primary" />
                  <span>{detailData?.email ?? detailRow?.email}</span>
                </p>
                {detailRow ? (
                  <p className="font-mono-tabular flex items-center gap-1.5">
                    <Calendar className="size-3.5 shrink-0 text-primary" />
                    <span>
                      Đăng ký lúc:{" "}
                      {formatVietnamDateTime(
                        detailData?.createdAt ?? detailRow.createdAt,
                      )}
                    </span>
                  </p>
                ) : null}
                {detailRow &&
                (detailData?.checkedInAt ?? detailRow.checkedInAt) ? (
                  <p className="font-mono-tabular flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="size-3.5 shrink-0" />
                    <span>
                      Check-in lúc:{" "}
                      {formatVietnamDateTime(
                        (detailData?.checkedInAt ?? detailRow.checkedInAt)!,
                      )}
                    </span>
                  </p>
                ) : null}
              </div>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 border-t border-border pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Thông tin trả lời biểu mẫu
            </p>

            {detailLoading && !detailData ? (
              <AdminRegistrationDetailSkeleton
                items={Math.max(3, Math.min(5, data.customFields.length || 3))}
              />
            ) : (
              <div className="space-y-2.5">
                {(detailData
                  ? detailData.fieldAnswers
                  : data.customFields.map((field) => ({
                      fieldId: field.id,
                      label: field.label,
                      type: field.type,
                      displayValue:
                        detailRow?.formattedAnswers[field.id] ?? "",
                    }))
                ).map((item) => (
                  <div
                    key={item.fieldId}
                    className="rounded-md border border-border bg-[var(--wave-surface)]/60 p-3"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {item.label}
                    </p>
                    <p
                      className={
                        item.type === "phone" ||
                        item.type === "number" ||
                        item.type === "date"
                          ? "font-mono-tabular mt-1 whitespace-pre-wrap text-sm font-medium text-foreground"
                          : "mt-1 whitespace-pre-wrap text-sm font-medium text-foreground"
                      }
                    >
                      {item.displayValue || (
                        <span className="text-xs font-normal italic text-muted-foreground">
                          Không có câu trả lời
                        </span>
                      )}
                    </p>
                  </div>
                ))}

                {data.customFields.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Sự kiện này chỉ thu thập 2 thông tin hệ thống (Họ và tên,
                    Email).
                  </p>
                ) : null}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 pt-2">
            {detailRow &&
            (detailData?.status ?? detailRow.status) === "CONFIRMED" ? (
              <>
                <Button
                  type="button"
                  variant={
                    (detailData?.checkedIn ?? detailRow.checkedIn)
                      ? "outline"
                      : "default"
                  }
                  size="sm"
                  disabled={Boolean(checkInPendingIds[detailRow.id])}
                  onClick={() =>
                    void handleToggleCheckIn(
                      detailRow,
                      !(detailData?.checkedIn ?? detailRow.checkedIn),
                    )
                  }
                >
                  {checkInPendingIds[detailRow.id] ? (
                    <Loader2
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Check className="size-3.5" aria-hidden="true" />
                  )}
                  {(detailData?.checkedIn ?? detailRow.checkedIn)
                    ? "Bỏ check-in"
                    : "Đánh dấu Check-in"}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setCancelTarget(detailRow)}
                >
                  <Ban className="size-3.5" aria-hidden="true" />
                  Hủy đăng ký
                </Button>
              </>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setDetailRow(null);
                setDetailData(null);
              }}
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Soft-Cancel Confirmation Dialog */}
      <ConfirmationDialog
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open && !cancelling) {
            setCancelTarget(null);
          }
        }}
        title="Xác nhận hủy đăng ký runner?"
        description={
          cancelTarget
            ? `Đăng ký của "${cancelTarget.fullName}" (${cancelTarget.email}) sẽ chuyển sang trạng thái CANCELLED (không xóa cứng dữ liệu) và hoàn lại 1 suất trống. Hệ thống sẽ không tự mở lại cổng đăng ký nếu sự kiện đang đóng thủ công.`
            : ""
        }
        confirmLabel="Xác nhận hủy đăng ký"
        variant="destructive"
        loading={cancelling}
        onConfirm={() => void handleConfirmCancel()}
      />
    </div>
  );
}

