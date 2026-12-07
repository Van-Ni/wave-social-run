"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowUpDown,
  ClipboardCheck,
  Copy,
  Eye,
  FileSliders,
  Globe,
  GlobeLock,
  Loader2,
  Lock,
  LockOpen,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAdminNavigation } from "@/components/admin/admin-navigation-context";
import { ConfirmationDialog } from "@/components/shared/confirmation-dialog";
import { DataTableShell } from "@/components/shared/data-table-shell";
import { Pagination } from "@/components/shared/pagination";
import {
  EventStatusBadge,
  RegistrationStatusBadge,
} from "@/components/shared/registration-status-badge";
import { SearchInput } from "@/components/shared/search-input";
import {
  EmptyState,
  ErrorState,
  TableSkeletonState,
} from "@/components/shared/status-states";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { formatVietnamDate, formatVietnamDateTime } from "@/lib/date";
import type { RegistrationAvailability } from "@/lib/events";
import { cn } from "@/lib/utils";
import type {
  AdminEventDto,
  PaginatedAdminEvents,
} from "@/services/event.service";

type ConfirmActionType = "unpublish" | "archive" | "closeRegistration";

interface ConfirmState {
  type: ConfirmActionType;
  event: AdminEventDto;
}

export function AdminEventsManager({
  initialData,
}: {
  initialData: PaginatedAdminEvents;
}) {
  const router = useRouter();
  const { startNavigation } = useAdminNavigation();
  const [data, setData] = useState<PaginatedAdminEvents>(initialData);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [regStatusFilter, setRegStatusFilter] = useState<
    "ALL" | RegistrationAvailability
  >("ALL");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        registrationStatus: regStatusFilter,
        sortBy: "eventDate",
        sortOrder,
        page: String(page),
        pageSize: "10",
      });
      if (debouncedSearch.trim()) {
        params.set("search", debouncedSearch.trim());
      }

      const res = await fetch(`/api/admin/events?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.status === 401) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }

      const payload = (await res.json().catch(() => ({}))) as {
        data?: AdminEventDto[];
        meta?: PaginatedAdminEvents["meta"];
        error?: { message?: string };
      };

      if (!res.ok || !payload.data || !payload.meta) {
        throw new Error(
          payload.error?.message ?? "Không thể tải danh sách sự kiện.",
        );
      }

      setData({ items: payload.data, meta: payload.meta });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách sự kiện.",
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, regStatusFilter, router, sortOrder, statusFilter]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    void fetchEvents();
  }, [fetchEvents]);

  async function runEventAction(
    event: AdminEventDto,
    endpoint: string,
    successMessage: string,
    onSuccess?: (resultEvent?: AdminEventDto) => void,
  ) {
    setActionLoadingId(event.id);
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
        toast.error(payload.error?.message ?? "Thao tác không thành công.");
        return;
      }
      toast.success(successMessage);
      if (onSuccess) {
        onSuccess(payload.data?.event);
      } else {
        await fetchEvents();
        router.refresh();
      }
    } catch {
      toast.error("Không thể kết nối đến máy chủ.");
    } finally {
      setActionLoadingId(null);
      setConfirmState(null);
    }
  }

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setRegStatusFilter("ALL");
    setSortOrder("desc");
    setPage(1);
  }

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== "ALL" ||
    regStatusFilter !== "ALL";

  return (
    <>
      <DataTableShell
        toolbar={
          <div className="flex w-full flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Tìm theo tên sự kiện, địa điểm..."
                ariaLabel="Tìm kiếm sự kiện"
                className="w-full sm:w-64"
              />

              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label="Lọc trạng thái sự kiện"
                  className="h-10 w-full sm:w-40"
                >
                  <SelectValue placeholder="Trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Mọi trạng thái</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="ARCHIVED">Archived</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={regStatusFilter}
                onValueChange={(value) => {
                  setRegStatusFilter(value as "ALL" | RegistrationAvailability);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label="Lọc trạng thái đăng ký"
                  className="h-10 w-full sm:w-44"
                >
                  <SelectValue placeholder="Đăng ký" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Mọi trạng thái ĐK</SelectItem>
                  <SelectItem value="OPEN">Đang mở (OPEN)</SelectItem>
                  <SelectItem value="SOLD_OUT">Đủ suất (SOLD_OUT)</SelectItem>
                  <SelectItem value="CLOSED">Đang đóng (CLOSED)</SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                >
                  <RotateCcw className="size-3.5" />
                  Đặt lại
                </Button>
              ) : null}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
                setPage(1);
              }}
              className="w-full sm:w-auto"
            >
              <ArrowUpDown className="size-3.5" />
              Ngày chạy: {sortOrder === "desc" ? "Mới nhất" : "Cũ nhất"}
            </Button>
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
            <TableSkeletonState rows={5} className="border-0 p-0" />
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState
              title="Không thể tải danh sách sự kiện"
              description={error}
              onRetry={() => void fetchEvents()}
            />
          </div>
        ) : data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={
                hasActiveFilters
                  ? "Không tìm thấy sự kiện phù hợp"
                  : "Chưa có sự kiện WAVE nào"
              }
              description={
                hasActiveFilters
                  ? "Thử thay đổi từ khóa hoặc đặt lại bộ lọc để xem các sự kiện khác."
                  : "Tạo sự kiện Social Run đầu tiên để bắt đầu quản lý lịch chạy và form đăng ký."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetFilters}
                  >
                    Đặt lại bộ lọc
                  </Button>
                ) : (
                  <Button asChild size="sm">
                    <Link href="/admin/events/new">
                      <Plus className="size-4" />
                      Tạo sự kiện đầu tiên
                    </Link>
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-56">Sự kiện</TableHead>
                <TableHead className="whitespace-nowrap">
                  Ngày chạy
                </TableHead>
                <TableHead className="min-w-44">Địa điểm</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Đăng ký</TableHead>
                <TableHead className="text-right">Tổng suất</TableHead>
                <TableHead className="text-right">Đã ĐK</TableHead>
                <TableHead className="text-right">Còn lại</TableHead>
                <TableHead className="whitespace-nowrap">Ngày tạo</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((event) => {
                const isBusy = actionLoadingId === event.id;
                return (
                  <TableRow
                    key={event.id}
                    className={cn(isBusy && "opacity-60 transition-opacity")}
                  >
                    <TableCell>
                      <Link
                        href={`/admin/events/${event.id}`}
                        className="font-semibold text-foreground transition-colors hover:text-primary"
                      >
                        {event.title}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono-tabular whitespace-nowrap text-xs">
                      {event.eventDate ? (
                        formatVietnamDateTime(event.eventDate)
                      ) : (
                        <span className="text-amber-700">Chưa đặt lịch</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-52 truncate text-xs text-muted-foreground">
                      {event.location}
                    </TableCell>
                    <TableCell>
                      <EventStatusBadge status={event.status} />
                    </TableCell>
                    <TableCell>
                      <RegistrationStatusBadge
                        availability={event.registrationAvailability}
                      />
                    </TableCell>
                    <TableCell className="font-mono-tabular text-right text-xs font-semibold">
                      {event.capacity}
                    </TableCell>
                    <TableCell className="font-mono-tabular text-right text-xs font-semibold text-primary">
                      {event.registeredCount}
                    </TableCell>
                    <TableCell className="font-mono-tabular text-right text-xs font-semibold">
                      {event.remainingSlots}
                    </TableCell>
                    <TableCell className="font-mono-tabular whitespace-nowrap text-xs text-muted-foreground">
                      {formatVietnamDate(event.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={isBusy}
                            aria-label={`Thao tác cho ${event.title}`}
                          >
                            {isBusy ? (
                              <Loader2
                                className="size-4 animate-spin text-primary"
                                aria-hidden="true"
                              />
                            ) : (
                              <MoreHorizontal className="size-4" />
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem asChild>
                            <Link href={`/admin/events/${event.id}`}>
                              <Eye className="size-4" />
                              Xem chi tiết
                            </Link>
                          </DropdownMenuItem>

                          {event.status !== "ARCHIVED" ? (
                            <DropdownMenuItem asChild>
                              <Link href={`/admin/events/${event.id}/edit`}>
                                <Pencil className="size-4" />
                                Chỉnh sửa
                              </Link>
                            </DropdownMenuItem>
                          ) : null}

                          <DropdownMenuItem asChild>
                            <Link href={`/admin/events/${event.id}/form`}>
                              <FileSliders className="size-4" />
                              Thiết kế Form đăng ký
                            </Link>
                          </DropdownMenuItem>

                          <DropdownMenuItem asChild>
                            <Link href={`/admin/events/${event.id}/registrations`}>
                              <Users className="size-4" />
                              Quản lý Runners
                            </Link>
                          </DropdownMenuItem>

                          <DropdownMenuItem asChild>
                            <Link href={`/admin/events/${event.id}/checkin`}>
                              <ClipboardCheck className="size-4" />
                              Check-in ngày chạy
                            </Link>
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onSelect={() => {
                              void runEventAction(
                                event,
                                "duplicate",
                                "Đã sao chép sự kiện sang bản nháp mới.",
                                (created) => {
                                  if (created) {
                                    const targetHref = `/admin/events/${created.id}/edit`;
                                    startNavigation(targetHref);
                                    router.push(targetHref);
                                    router.refresh();
                                  }
                                },
                              );
                            }}
                          >
                            <Copy className="size-4" />
                            Sao chép (Duplicate)
                          </DropdownMenuItem>

                          <DropdownMenuSeparator />

                          {event.status === "DRAFT" ? (
                            <DropdownMenuItem
                              onSelect={() => {
                                void runEventAction(
                                  event,
                                  "publish",
                                  "Đã Publish sự kiện thành công.",
                                );
                              }}
                            >
                              <Globe className="size-4" />
                              Publish sự kiện
                            </DropdownMenuItem>
                          ) : null}

                          {event.status === "PUBLISHED" ? (
                            <>
                              {!event.registrationEnabled ? (
                                <DropdownMenuItem
                                  onSelect={() => {
                                    void runEventAction(
                                      event,
                                      "registration/open",
                                      "Đã bật mở đăng ký cho sự kiện.",
                                    );
                                  }}
                                >
                                  <LockOpen className="size-4" />
                                  Mở đăng ký
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  onSelect={() =>
                                    setConfirmState({
                                      type: "closeRegistration",
                                      event,
                                    })
                                  }
                                >
                                  <Lock className="size-4" />
                                  Đóng đăng ký
                                </DropdownMenuItem>
                              )}

                              <DropdownMenuItem
                                onSelect={() =>
                                  setConfirmState({ type: "unpublish", event })
                                }
                              >
                                <GlobeLock className="size-4" />
                                Hủy công khai (Unpublish)
                              </DropdownMenuItem>
                            </>
                          ) : null}

                          {event.status !== "ARCHIVED" ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() =>
                                  setConfirmState({ type: "archive", event })
                                }
                                className="text-destructive focus:text-destructive"
                              >
                                <Archive className="size-4" />
                                Lưu trữ (Archive)
                              </DropdownMenuItem>
                            </>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </DataTableShell>

      <ConfirmationDialog
        open={confirmState !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmState(null);
        }}
        title={
          confirmState?.type === "unpublish"
            ? "Hủy công khai (Unpublish) sự kiện?"
            : confirmState?.type === "closeRegistration"
              ? "Đóng cổng đăng ký thủ công?"
              : "Lưu trữ (Archive) sự kiện này?"
        }
        description={
          confirmState?.type === "unpublish"
            ? `Sự kiện "${confirmState.event.title}" sẽ chuyển về trạng thái DRAFT và tạm đóng đăng ký. Toàn bộ dữ liệu runner đã đăng ký vẫn được giữ nguyên.`
            : confirmState?.type === "closeRegistration"
              ? `Runner sẽ không thể gửi đăng ký mới cho "${confirmState.event.title}" cho tới khi bạn mở lại. Dữ liệu đã đăng ký không bị ảnh hưởng.`
              : confirmState
                ? `Sự kiện "${confirmState.event.title}" sẽ chuyển sang ARCHIVED và đóng đăng ký vĩnh viễn (không xóa cứng). Bạn vẫn có thể xem thông tin, sao chép sự kiện và xuất dữ liệu.`
                : ""
        }
        confirmLabel={
          confirmState?.type === "unpublish"
            ? "Xác nhận Unpublish"
            : confirmState?.type === "closeRegistration"
              ? "Xác nhận đóng đăng ký"
              : "Xác nhận Archive"
        }
        variant={
          confirmState?.type === "closeRegistration" ? "default" : "destructive"
        }
        loading={actionLoadingId !== null}
        onConfirm={() => {
          if (!confirmState) return;
          if (confirmState.type === "unpublish") {
            void runEventAction(
              confirmState.event,
              "unpublish",
              "Đã chuyển sự kiện về bản nháp (DRAFT).",
            );
          } else if (confirmState.type === "closeRegistration") {
            void runEventAction(
              confirmState.event,
              "registration/close",
              "Đã đóng đăng ký thủ công cho sự kiện.",
            );
          } else {
            void runEventAction(
              confirmState.event,
              "archive",
              "Đã lưu trữ (Archive) sự kiện thành công.",
            );
          }
        }}
      />
    </>
  );
}

