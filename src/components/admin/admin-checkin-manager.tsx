"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gift,
  Loader2,
  Mail,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { AdminCheckInListSkeleton } from "@/components/admin/admin-skeletons";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState, ErrorState } from "@/components/shared/status-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEFAULT_SANTA_TAG_LABEL,
  detectDefaultCheckInTag,
  doesRegistrationMatchCheckInTag,
  getCheckInChoiceFields,
  getCheckInTagStorageKey,
  getDefaultCheckInTagLabel,
  isPositiveOptionLabel,
  isSameCheckInTagConfig,
  isSantaGiftText,
  MAX_CHECKIN_TAG_LABEL_LENGTH,
  resolveCheckInTagConfig,
  type CheckInHighlightTagConfig,
  type StoredCheckInHighlightTagPreference,
} from "@/lib/admin-checkin-tag";
import { formatVietnamDateTime, formatVietnamTimeInput } from "@/lib/date";
import { FIELD_TYPE_META } from "@/lib/form-schema";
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
const NO_TAG_FIELD_VALUE = "__NONE__";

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

  // Runner highlight tag (auto-detects Santa gift exchange question; customizable per event)
  const [tagConfig, setTagConfig] = useState<CheckInHighlightTagConfig | null>(
    () => detectDefaultCheckInTag(initialData.customFields),
  );
  const [tagOnlyFilter, setTagOnlyFilter] = useState(false);
  const [tagDialogOpen, setTagDialogOpen] = useState(false);
  const [draftFieldId, setDraftFieldId] = useState<string>(NO_TAG_FIELD_VALUE);
  const [draftOptionIds, setDraftOptionIds] = useState<string[]>([]);
  const [draftLabel, setDraftLabel] = useState<string>(DEFAULT_SANTA_TAG_LABEL);
  const [draftLabelTouched, setDraftLabelTouched] = useState(false);

  // Track per-runner in-flight check-in toggles so multiple runners can be ticked rapidly
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const isFirstMount = useRef(true);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(
        getCheckInTagStorageKey(initialData.event.id),
      );
      if (!raw) {
        setTagConfig(detectDefaultCheckInTag(initialData.customFields));
        return;
      }
      const parsed: unknown = JSON.parse(raw);
      setTagConfig(resolveCheckInTagConfig(parsed, initialData.customFields));
    } catch {
      setTagConfig(detectDefaultCheckInTag(initialData.customFields));
    }
  }, [initialData.event.id, initialData.customFields]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  const choiceFields = useMemo(
    () => getCheckInChoiceFields(data.customFields),
    [data.customFields],
  );

  const autoDetectedTag = useMemo(
    () => detectDefaultCheckInTag(data.customFields),
    [data.customFields],
  );

  const activeTagField = useMemo(() => {
    if (!tagConfig) return null;
    return (
      choiceFields.find((field) => field.id === tagConfig.fieldId) ?? null
    );
  }, [choiceFields, tagConfig]);

  const activeTagConfig = useMemo<CheckInHighlightTagConfig | null>(() => {
    if (!tagConfig || !activeTagField) return null;
    const validOptionIds = tagConfig.optionIds.filter((optId) =>
      activeTagField.options.some((opt) => opt.id === optId),
    );
    if (validOptionIds.length === 0) return null;
    return {
      ...tagConfig,
      optionIds: validOptionIds,
    };
  }, [activeTagField, tagConfig]);

  const isSantaHighlight = useMemo(() => {
    if (!activeTagConfig || !activeTagField) return false;
    return (
      isSantaGiftText(activeTagConfig.label) ||
      isSantaGiftText(activeTagField.label) ||
      activeTagField.options.some(
        (opt) =>
          activeTagConfig.optionIds.includes(opt.id) &&
          isSantaGiftText(opt.label),
      )
    );
  }, [activeTagConfig, activeTagField]);

  const activeTagFilterFieldId =
    tagOnlyFilter && activeTagConfig ? activeTagConfig.fieldId : "";
  const activeTagFilterOptionIdsKey =
    tagOnlyFilter && activeTagConfig
      ? [...activeTagConfig.optionIds].sort().join("\u0000")
      : "";

  const isDefaultTagSelection = useMemo(
    () => isSameCheckInTagConfig(activeTagConfig, autoDetectedTag),
    [activeTagConfig, autoDetectedTag],
  );

  const draftSelectedField = useMemo(() => {
    if (draftFieldId === NO_TAG_FIELD_VALUE) return null;
    return choiceFields.find((field) => field.id === draftFieldId) ?? null;
  }, [choiceFields, draftFieldId]);

  const persistTagPreference = useCallback(
    (preference: StoredCheckInHighlightTagPreference | null) => {
      const storageKey = getCheckInTagStorageKey(data.event.id);
      try {
        if (preference === null) {
          window.localStorage.removeItem(storageKey);
        } else {
          window.localStorage.setItem(storageKey, JSON.stringify(preference));
        }
      } catch {
        // Ignore storage quota or private browsing restrictions
      }
    },
    [data.event.id],
  );

  function handleOpenTagDialog() {
    if (activeTagConfig) {
      setDraftFieldId(activeTagConfig.fieldId);
      setDraftOptionIds([...activeTagConfig.optionIds]);
      setDraftLabel(activeTagConfig.label);
      setDraftLabelTouched(false);
    } else {
      setDraftFieldId(NO_TAG_FIELD_VALUE);
      setDraftOptionIds([]);
      setDraftLabel(DEFAULT_SANTA_TAG_LABEL);
      setDraftLabelTouched(false);
    }
    setTagDialogOpen(true);
  }

  function handleDraftFieldChange(nextFieldId: string) {
    setDraftFieldId(nextFieldId);
    setDraftLabelTouched(false);

    if (nextFieldId === NO_TAG_FIELD_VALUE) {
      setDraftOptionIds([]);
      setDraftLabel("");
      return;
    }

    const nextField = choiceFields.find((field) => field.id === nextFieldId);
    if (!nextField) {
      setDraftOptionIds([]);
      setDraftLabel("");
      return;
    }

    const detectedForField =
      autoDetectedTag?.fieldId === nextField.id
        ? autoDetectedTag
        : detectDefaultCheckInTag([nextField]);

    let preselectedOptionIds: string[] = [];
    if (detectedForField) {
      preselectedOptionIds = [...detectedForField.optionIds];
    } else {
      const positiveOpts = nextField.options.filter((opt) =>
        isPositiveOptionLabel(opt.label),
      );
      if (positiveOpts.length > 0) {
        preselectedOptionIds = positiveOpts.map((opt) => opt.id);
      } else if (nextField.options.length === 1) {
        preselectedOptionIds = [nextField.options[0]!.id];
      }
    }

    setDraftOptionIds(preselectedOptionIds);
    setDraftLabel(getDefaultCheckInTagLabel(nextField, preselectedOptionIds));
  }

  function handleToggleDraftOption(optionId: string, checked: boolean) {
    const nextOptionIds = checked
      ? Array.from(new Set([...draftOptionIds, optionId]))
      : draftOptionIds.filter((id) => id !== optionId);

    setDraftOptionIds(nextOptionIds);

    if (!draftLabelTouched && draftSelectedField && nextOptionIds.length > 0) {
      setDraftLabel(
        getDefaultCheckInTagLabel(draftSelectedField, nextOptionIds),
      );
    }
  }

  function handleSaveTagConfig() {
    if (draftFieldId === NO_TAG_FIELD_VALUE) {
      setTagConfig(null);
      setTagOnlyFilter(false);
      setPage(1);
      persistTagPreference(autoDetectedTag ? { mode: "disabled" } : null);
      setTagDialogOpen(false);
      toast.info("Đã tắt tag nổi bật trên danh sách check-in.");
      return;
    }

    if (!draftSelectedField || draftOptionIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 đáp án để gắn tag.");
      return;
    }

    const cleanLabel =
      draftLabel.trim().slice(0, MAX_CHECKIN_TAG_LABEL_LENGTH) ||
      getDefaultCheckInTagLabel(draftSelectedField, draftOptionIds);

    const nextConfig: CheckInHighlightTagConfig = {
      fieldId: draftSelectedField.id,
      optionIds: draftOptionIds,
      label: cleanLabel,
      isAutoDetected: false,
    };

    if (isSameCheckInTagConfig(nextConfig, autoDetectedTag)) {
      setTagConfig(autoDetectedTag);
      persistTagPreference(null);
    } else {
      setTagConfig(nextConfig);
      persistTagPreference({
        mode: "custom",
        fieldId: nextConfig.fieldId,
        optionIds: nextConfig.optionIds,
        label: nextConfig.label,
      });
    }

    if (tagOnlyFilter) {
      setPage(1);
    }
    setTagDialogOpen(false);
    toast.success(`Đã áp dụng tag "${cleanLabel}" lên danh sách check-in.`);
  }

  function handleResetTagToDefault() {
    setTagConfig(autoDetectedTag);
    if (!autoDetectedTag) {
      setTagOnlyFilter(false);
    }
    setPage(1);
    persistTagPreference(null);
    setTagDialogOpen(false);
    toast.info(
      autoDetectedTag
        ? `Đã khôi phục tag tự nhận diện "${autoDetectedTag.label}".`
        : "Đã khôi phục mặc định (chưa gắn tag).",
    );
  }

  // Show up to 3 concise preview fields (excluding the field already promoted to the prominent tag)
  const previewFields = useMemo(() => {
    const excludedFieldId = activeTagConfig?.fieldId ?? null;
    const candidates = excludedFieldId
      ? data.customFields.filter((f) => f.id !== excludedFieldId)
      : data.customFields;
    const prioritized = [
      ...candidates.filter((f) => f.type === "phone"),
      ...candidates.filter((f) => f.type === "radio" || f.type === "select"),
      ...candidates.filter(
        (f) => f.type !== "phone" && f.type !== "radio" && f.type !== "select",
      ),
    ];
    return prioritized.slice(0, 3);
  }, [activeTagConfig?.fieldId, data.customFields]);

  const fetchRunners = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { sortBy, sortOrder } = parseSortValue(sortOption);
      const params = new URLSearchParams();
      params.set("status", "CONFIRMED");
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (checkInFilter !== "ALL") params.set("checkIn", checkInFilter);
      if (activeTagFilterFieldId && activeTagFilterOptionIdsKey) {
        for (const optionId of activeTagFilterOptionIdsKey.split("\u0000")) {
          params.append(`answer[${activeTagFilterFieldId}]`, optionId);
        }
      }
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
    activeTagFilterFieldId,
    activeTagFilterOptionIdsKey,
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
    tagOnlyFilter ||
    sortOption !== DEFAULT_SORT;

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setCheckInFilter("ALL");
    setTagOnlyFilter(false);
    setSortOption(DEFAULT_SORT);
    setPage(1);
  }

  const ActiveTagIcon = isSantaHighlight ? Gift : Tag;
  const draftPreviewLabel =
    draftLabel.trim() ||
    (draftSelectedField && draftOptionIds.length > 0
      ? getDefaultCheckInTagLabel(draftSelectedField, draftOptionIds)
      : DEFAULT_SANTA_TAG_LABEL);
  const isDraftSanta = Boolean(
    draftSelectedField &&
      (isSantaGiftText(draftPreviewLabel) ||
        isSantaGiftText(draftSelectedField.label) ||
        draftSelectedField.options.some(
          (opt) =>
            draftOptionIds.includes(opt.id) && isSantaGiftText(opt.label),
        )),
  );
  const DraftTagIcon = isDraftSanta ? Gift : Tag;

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

      {/* Search + Quick Filter Pills + Sort + Highlight Tag Selector */}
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

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenTagDialog}
              className={cn(
                "h-10 gap-1.5 px-3",
                activeTagConfig
                  ? "border-rose-200 bg-rose-50/70 text-rose-800 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-900"
                  : "text-foreground",
              )}
            >
              {activeTagConfig ? (
                <>
                  <ActiveTagIcon
                    className="size-4 text-rose-600"
                    aria-hidden="true"
                  />
                  <span className="max-w-36 truncate">
                    Tag: {activeTagConfig.label}
                  </span>
                </>
              ) : (
                <>
                  <SlidersHorizontal
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>Gắn tag Santa</span>
                </>
              )}
            </Button>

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

        {/* 1-Tap Filter Segmented Pills + Quick Tag Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <div className="flex flex-wrap items-center gap-2">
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

            {activeTagConfig ? (
              <>
                <span
                  aria-hidden="true"
                  className="hidden h-5 w-px bg-border sm:inline-block"
                />
                <button
                  type="button"
                  aria-pressed={tagOnlyFilter}
                  onClick={() => {
                    setTagOnlyFilter((prev) => !prev);
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    tagOnlyFilter
                      ? "border-rose-600 bg-rose-600 text-white shadow-xs hover:bg-rose-700"
                      : "border-rose-200 bg-rose-50/75 text-rose-700 hover:border-rose-300 hover:bg-rose-100/80",
                  )}
                >
                  <ActiveTagIcon
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Chỉ hiện: {activeTagConfig.label}</span>
                </button>
              </>
            ) : null}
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
          <AdminCheckInListSkeleton rows={6} />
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
                  ? "Thử nhập lại từ khóa tìm kiếm, tắt bộ lọc tag hoặc chuyển sang tab Tất cả."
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
          <ul
            className="divide-y divide-border"
            aria-label="Danh sách check-in runner"
          >
            {data.items.map((row) => {
              const isBusy = Boolean(pendingIds[row.id]);
              const isChecked = row.checkedIn;
              const checkInTimeShort = row.checkedInAt
                ? formatVietnamTimeInput(row.checkedInAt)
                : null;
              const checkInFullTitle = row.checkedInAt
                ? `Check-in lúc ${formatVietnamDateTime(row.checkedInAt)}`
                : undefined;

              const isTagMatched =
                activeTagConfig !== null &&
                activeTagField !== null &&
                doesRegistrationMatchCheckInTag(
                  row.answers,
                  activeTagField,
                  activeTagConfig,
                );
              const tagAnswerSummary =
                isTagMatched && activeTagField
                  ? row.formattedAnswers[activeTagField.id]
                  : "";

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
                        {isTagMatched && activeTagConfig && activeTagField ? (
                          <span
                            title={
                              tagAnswerSummary
                                ? `${activeTagField.label}: ${tagAnswerSummary}`
                                : activeTagField.label
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 shadow-2xs"
                          >
                            <ActiveTagIcon
                              className="size-3 shrink-0 text-rose-600"
                              aria-hidden="true"
                            />
                            {activeTagConfig.label}
                          </span>
                        ) : null}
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

      {/* Highlight Tag Configuration Dialog */}
      <Dialog open={tagDialogOpen} onOpenChange={setTagDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift className="size-5 text-rose-600" aria-hidden="true" />
              Tag nổi bật trên danh sách Check-in
            </DialogTitle>
            <DialogDescription>
              Chọn câu hỏi và đáp án từ Form đăng ký để hiển thị tag nổi bật bên
              cạnh tên runner (ví dụ: người tham gia trao đổi quà Santa).
            </DialogDescription>
          </DialogHeader>

          {choiceFields.length === 0 ? (
            <div className="space-y-3 rounded-lg border border-border bg-muted/35 p-4 text-sm text-muted-foreground">
              <p>
                Sự kiện hiện chưa có câu hỏi dạng lựa chọn (Radio, Dropdown hoặc
                Checkbox) trong Form đăng ký.
              </p>
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/events/${data.event.id}/form`}>
                  Mở Registration Form để thêm câu hỏi
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Step 1: Select form question */}
              <div className="space-y-2">
                <Label htmlFor="checkin-tag-field-select">
                  Câu hỏi trong Form đăng ký
                </Label>
                <Select
                  value={draftFieldId}
                  onValueChange={handleDraftFieldChange}
                >
                  <SelectTrigger
                    id="checkin-tag-field-select"
                    className="w-full min-w-0"
                  >
                    <SelectValue placeholder="Chọn câu hỏi..." />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    className="max-w-[var(--radix-select-trigger-width)]"
                  >
                    <SelectItem value={NO_TAG_FIELD_VALUE}>
                      Không hiển thị tag
                    </SelectItem>
                    {choiceFields.map((field) => (
                      <SelectItem key={field.id} value={field.id}>
                        {field.label} ({FIELD_TYPE_META[field.type].shortLabel})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {draftSelectedField ? (
                <>
                  {/* Step 2: Choose matching options */}
                  <div className="space-y-2">
                    <Label>Đáp án được gắn tag (chọn 1 hoặc nhiều)</Label>
                    <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-border bg-muted/20 p-3">
                      {draftSelectedField.options.map((option) => {
                        const checked = draftOptionIds.includes(option.id);
                        const checkboxId = `checkin-tag-opt-${option.id}`;
                        return (
                          <label
                            key={option.id}
                            htmlFor={checkboxId}
                            className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-background"
                          >
                            <Checkbox
                              id={checkboxId}
                              checked={checked}
                              onCheckedChange={(value) =>
                                handleToggleDraftOption(
                                  option.id,
                                  value === true,
                                )
                              }
                            />
                            <span className="text-foreground">
                              {option.label}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 3: Tag label + Live preview */}
                  <div className="space-y-2">
                    <Label htmlFor="checkin-tag-label-input">
                      Tên hiển thị trên tag
                    </Label>
                    <Input
                      id="checkin-tag-label-input"
                      value={draftLabel}
                      maxLength={MAX_CHECKIN_TAG_LABEL_LENGTH}
                      placeholder={DEFAULT_SANTA_TAG_LABEL}
                      onChange={(e) => {
                        setDraftLabel(e.target.value);
                        setDraftLabelTouched(true);
                      }}
                    />
                    <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
                      <span>Xem trước:</span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                        <DraftTagIcon
                          className="size-3 shrink-0 text-rose-600"
                          aria-hidden="true"
                        />
                        {draftPreviewLabel}
                      </span>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )}

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {!isDefaultTagSelection ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetTagToDefault}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Khôi phục mặc định
                </Button>
              ) : null}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTagDialogOpen(false)}
              >
                Đóng
              </Button>
              {choiceFields.length > 0 ? (
                <Button
                  type="button"
                  disabled={
                    draftFieldId !== NO_TAG_FIELD_VALUE &&
                    draftOptionIds.length === 0
                  }
                  onClick={handleSaveTagConfig}
                >
                  Áp dụng
                </Button>
              ) : null}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
