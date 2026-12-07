import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Razor-thin indeterminate WAVE Tide top loading bar synchronized with Next.js
 * App Router Suspense (`loading.tsx`) boundaries — automatically unmounts the
 * instant the route resolves.
 */
export function AdminTopLoadingBar() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] overflow-hidden bg-[var(--wave-tide-soft)]"
    >
      <div className="animate-wave-loading-bar h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[var(--wave-tide)] to-transparent" />
    </div>
  );
}

export function AdminPageHeaderSkeleton({
  actionCount = 1,
  compact = false,
}: {
  actionCount?: number;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        compact ? "pb-4" : "pb-6",
      )}
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-44 sm:h-9 sm:w-64" />
        <Skeleton className="h-4 w-64 max-w-full sm:w-96" />
      </div>
      {actionCount > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: actionCount }, (_, index) => (
            <Skeleton
              key={index}
              className={cn(
                "h-9 rounded-md",
                index === actionCount - 1 ? "w-32" : "w-24",
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function AdminStatCardSkeleton({ accent = false }: { accent?: boolean }) {
  return (
    <Card
      className={cn(
        "gap-0 border py-0 shadow-none",
        accent
          ? "border-[var(--wave-tide-border)] bg-[var(--wave-tide-soft)]/45"
          : "border-border bg-card",
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton
            className={cn(
              "size-8 shrink-0 rounded-md",
              accent && "bg-[var(--wave-tide-border)]/45",
            )}
          />
        </div>
        <Skeleton className="mt-3.5 h-8 w-20" />
        <Skeleton className="mt-2 h-3.5 w-32" />
      </CardContent>
    </Card>
  );
}

export function AdminEventTabsSkeleton({
  activeTab,
}: {
  activeTab: "overview" | "form" | "registrations" | "checkin";
}) {
  const tabs = [
    { key: "overview", width: "w-16" },
    { key: "form", width: "w-28" },
    { key: "registrations", width: "w-16" },
    { key: "checkin", width: "w-16" },
  ] as const;

  return (
    <div
      aria-hidden="true"
      className="mb-6 flex overflow-x-auto border-b border-border"
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab;
        return (
          <div
            key={tab.key}
            className="relative inline-flex shrink-0 items-center gap-2 px-4 py-3"
          >
            <Skeleton className="size-4 rounded-sm" />
            <Skeleton className={cn("h-4", tab.width)} />
            {isActive ? (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary/70" />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function AdminTableCardSkeleton({
  rows = 6,
  withToolbar = false,
  withSecondaryFilterRow = false,
  withFooter = false,
}: {
  rows?: number;
  withToolbar?: boolean;
  withSecondaryFilterRow?: boolean;
  withFooter?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      {withToolbar ? (
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <Skeleton className="h-10 w-full sm:w-64" />
              <Skeleton className="h-10 w-full sm:w-40" />
              <Skeleton className="h-10 w-full sm:w-44" />
            </div>
            <Skeleton className="h-9 w-full sm:w-40" />
          </div>

          {withSecondaryFilterRow ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-9 w-44" />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Table Header */}
      <div className="flex items-center gap-4 border-b border-border bg-muted/40 px-4 py-3">
        <Skeleton className="h-3.5 w-36 sm:w-48" />
        <Skeleton className="hidden h-3.5 w-24 sm:block" />
        <Skeleton className="hidden h-3.5 w-24 md:block" />
        <Skeleton className="hidden h-3.5 w-20 lg:block" />
        <Skeleton className="ml-auto h-3.5 w-16" />
        <Skeleton className="h-3.5 w-14" />
      </div>

      {/* Table Body Rows */}
      <div className="divide-y divide-border/75">
        {Array.from({ length: rows }, (_, index) => {
          const primaryWidth =
            index % 3 === 0
              ? "w-44 sm:w-60"
              : index % 3 === 1
                ? "w-36 sm:w-52"
                : "w-40 sm:w-56";
          return (
            <div key={index} className="flex items-center gap-4 px-4 py-3.5">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className={cn("h-4 max-w-full", primaryWidth)} />
                <Skeleton className="h-3 w-32 sm:hidden" />
              </div>
              <Skeleton className="hidden h-3.5 w-28 sm:block" />
              <Skeleton className="hidden h-5 w-20 rounded-full md:block" />
              <Skeleton className="hidden h-5 w-20 rounded-full lg:block" />
              <Skeleton className="ml-auto h-4 w-16" />
              <Skeleton className="size-7 shrink-0 rounded-md" />
            </div>
          );
        })}
      </div>

      {withFooter ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          <Skeleton className="h-4 w-36" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-8 w-20 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-md" />
            <Skeleton className="h-8 w-20 rounded-md" />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Matches the interactive runner checklist items inside `AdminCheckInManager`
 * (used both during route loading and client-side search/filter refreshes).
 */
export function AdminCheckInListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải danh sách check-in"
      className="divide-y divide-border"
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <Skeleton className="mt-0.5 size-10 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-3.5 w-7" />
                <Skeleton
                  className={cn(
                    "h-4.5",
                    index % 2 === 0 ? "w-40 sm:w-52" : "w-32 sm:w-44",
                  )}
                />
                {index % 3 === 0 ? (
                  <Skeleton className="h-5 w-24 rounded-full" />
                ) : null}
              </div>
              <Skeleton className="h-3.5 w-48 max-w-full" />
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <Skeleton className="h-5 w-28 rounded-md" />
                <Skeleton className="h-5 w-20 rounded-md" />
              </div>
            </div>
          </div>
          <div className="flex shrink-0 justify-end pl-13 sm:pl-0">
            <Skeleton className="h-9 w-28 rounded-md" />
          </div>
        </div>
      ))}
      <span className="sr-only">Đang tải danh sách check-in...</span>
    </div>
  );
}

/**
 * Matches the field-answer cards inside the Registration Detail Modal.
 */
export function AdminRegistrationDetailSkeleton({
  items = 4,
}: {
  items?: number;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải chi tiết câu trả lời"
      className="space-y-2.5"
    >
      {Array.from({ length: items }, (_, index) => (
        <div
          key={index}
          className="space-y-2 rounded-md border border-border bg-[var(--wave-surface)]/60 p-3"
        >
          <Skeleton className="h-3 w-28" />
          <Skeleton
            className={cn(
              "h-4",
              index % 2 === 0 ? "w-48 max-w-full" : "w-36 max-w-full",
            )}
          />
        </div>
      ))}
      <span className="sr-only">Đang tải chi tiết câu trả lời...</span>
    </div>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải trang Dashboard"
      className="space-y-6"
    >
      <AdminTopLoadingBar />

      <AdminPageHeaderSkeleton actionCount={1} />

      {/* 4 KPI Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCardSkeleton />
        <AdminStatCardSkeleton accent />
        <AdminStatCardSkeleton />
        <AdminStatCardSkeleton />
      </div>

      {/* Featured Event Card */}
      <Card className="gap-0 border border-border bg-card py-0 shadow-none">
        <CardHeader className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <Skeleton className="h-6 w-56 sm:w-72" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-8 w-32 rounded-md" />
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5 p-5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-2.5 w-full rounded-full" />
        </CardContent>
      </Card>

      {/* Recent Events Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-32" />
        </div>
        <AdminTableCardSkeleton rows={4} />
      </div>

      <span className="sr-only">Đang tải trang Dashboard...</span>
    </div>
  );
}

export function AdminEventsListSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải danh sách sự kiện"
      className="space-y-6"
    >
      <AdminTopLoadingBar />

      <AdminPageHeaderSkeleton actionCount={1} />
      <AdminTableCardSkeleton rows={6} withToolbar withFooter />

      <span className="sr-only">Đang tải danh sách sự kiện...</span>
    </div>
  );
}

export function AdminEventFormSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải biểu mẫu sự kiện"
      className="space-y-6"
    >
      <AdminTopLoadingBar />

      <AdminPageHeaderSkeleton actionCount={1} />

      {/* Basic Info Card */}
      <Card className="gap-0 border border-border bg-card py-0 shadow-none">
        <CardHeader className="border-b border-border p-5">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-5 p-5 sm:p-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-24 w-full" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Registration Config Card */}
      <Card className="gap-0 border border-border bg-card py-0 shadow-none">
        <CardHeader className="border-b border-border p-5">
          <Skeleton className="h-5 w-44" />
        </CardHeader>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="max-w-xs space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-16 w-full rounded-md" />
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Skeleton className="h-9 w-20 rounded-md" />
        <Skeleton className="h-9 w-40 rounded-md" />
      </div>

      <span className="sr-only">Đang tải biểu mẫu sự kiện...</span>
    </div>
  );
}

export function AdminEventDetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải chi tiết sự kiện"
    >
      <AdminTopLoadingBar />

      <AdminPageHeaderSkeleton actionCount={4} />

      {/* Status Badges Strip */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="h-4 w-36" />
      </div>

      <AdminEventTabsSkeleton activeTab="overview" />

      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <AdminStatCardSkeleton />
          <AdminStatCardSkeleton accent />
          <AdminStatCardSkeleton />
        </div>

        <Card className="gap-0 border border-border bg-card py-0 shadow-none">
          <CardHeader className="border-b border-border p-5">
            <Skeleton className="h-5 w-60" />
          </CardHeader>
          <CardContent className="space-y-5 p-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-28" />
              </div>
              <Skeleton className="h-2.5 w-full rounded-full" />
            </div>

            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-5 w-44" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-5 w-56 max-w-full" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Skeleton className="h-9 w-52 rounded-md" />
              <Skeleton className="h-9 w-40 rounded-md" />
              <Skeleton className="h-9 w-36 rounded-md" />
            </div>
          </CardContent>
        </Card>
      </div>

      <span className="sr-only">Đang tải chi tiết sự kiện...</span>
    </div>
  );
}

export function AdminFormBuilderSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải trình thiết kế Form"
    >
      <AdminTopLoadingBar />

      <AdminEventTabsSkeleton activeTab="form" />

      <div className="space-y-5">
        {/* Builder Header Card */}
        <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3.5 w-14" />
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3.5 w-28" />
          </div>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-7 w-56 sm:w-72" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-44 rounded-full" />
                <Skeleton className="h-5 w-36 rounded-full" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-9 w-52 rounded-md" />
              <Skeleton className="h-9 w-24 rounded-md" />
              <Skeleton className="h-9 w-28 rounded-md" />
            </div>
          </div>
        </div>

        {/* 12-Col Split Builder Workspace */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left 7 cols: Toolbar + Question Cards */}
          <div className="space-y-4 lg:col-span-7">
            <Card className="gap-0 border border-border bg-card py-0 shadow-none">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3.5 w-64 max-w-full" />
                </div>
                <Skeleton className="h-9 w-32 rounded-md" />
              </CardContent>
            </Card>

            <div className="space-y-3">
              {Array.from({ length: 4 }, (_, index) => (
                <Card
                  key={index}
                  className={cn(
                    "gap-0 border py-0 shadow-none",
                    index === 0
                      ? "border-[var(--wave-tide-border)] bg-[var(--wave-tide-soft)]/30"
                      : "border-border bg-card",
                  )}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Skeleton className="mt-1 h-5 w-3 shrink-0 rounded-xs" />
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Skeleton className="size-5 rounded" />
                          <Skeleton className="h-5 w-16 rounded-full" />
                          <Skeleton className="h-5 w-16 rounded-full" />
                        </div>
                        <Skeleton
                          className={cn(
                            "h-4.5",
                            index % 2 === 0 ? "w-48" : "w-60 max-w-full",
                          )}
                        />
                        {index >= 2 ? (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            <Skeleton className="h-5 w-16 rounded-md" />
                            <Skeleton className="h-5 w-20 rounded-md" />
                            <Skeleton className="h-5 w-14 rounded-md" />
                          </div>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1">
                        <Skeleton className="size-7 rounded-md" />
                        <Skeleton className="size-7 rounded-md" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Right 5 cols: Sticky Inspector */}
          <div className="hidden lg:col-span-5 lg:block">
            <Card className="gap-0 border border-border bg-card py-0 shadow-none">
              <CardContent className="space-y-5 p-5">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-28 w-full" />
                </div>
                <div className="flex items-center justify-between rounded-md border border-border p-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="size-5 rounded" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <span className="sr-only">Đang tải trình thiết kế Form...</span>
    </div>
  );
}

export function AdminRegistrationsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải danh sách runner"
    >
      <AdminTopLoadingBar />

      <AdminPageHeaderSkeleton actionCount={2} />
      <AdminEventTabsSkeleton activeTab="registrations" />

      <div className="space-y-6">
        {/* 5 KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <AdminStatCardSkeleton />
          <AdminStatCardSkeleton accent />
          <AdminStatCardSkeleton />
          <AdminStatCardSkeleton />
          <AdminStatCardSkeleton />
        </div>

        {/* Progress + Export Excel Card */}
        <div className="space-y-3 rounded-lg border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-4 w-40" />
            </div>
            <Skeleton className="h-9 w-36 rounded-md" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3.5 w-28" />
            </div>
            <Skeleton className="h-2.5 w-full rounded-full" />
          </div>
        </div>

        {/* Filter Toolbar + Runners Table */}
        <AdminTableCardSkeleton
          rows={6}
          withToolbar
          withSecondaryFilterRow
          withFooter
        />
      </div>

      <span className="sr-only">Đang tải danh sách runner...</span>
    </div>
  );
}

export function AdminCheckInPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải trang check-in"
    >
      <AdminTopLoadingBar />

      <AdminPageHeaderSkeleton actionCount={2} />
      <AdminEventTabsSkeleton activeTab="checkin" />

      <div className="space-y-5">
        {/* Live Check-in Progress Card */}
        <Card className="gap-0 border border-border bg-card py-0 shadow-none">
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Skeleton className="size-11 shrink-0 rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-8 w-36" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-8 w-24 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-2.5 w-full rounded-full" />
          </CardContent>
        </Card>

        {/* Search + Segmented Filter Card */}
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Skeleton className="h-10 w-full md:max-w-md" />
            <Skeleton className="h-10 w-full sm:w-52" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-9 w-24 rounded-full" />
              <Skeleton className="h-9 w-32 rounded-full" />
              <Skeleton className="h-9 w-28 rounded-full" />
            </div>
            <Skeleton className="h-4 w-32" />
          </div>
        </div>

        {/* Checklist Card */}
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <AdminCheckInListSkeleton rows={6} />
        </div>
      </div>

      <span className="sr-only">Đang tải trang check-in...</span>
    </div>
  );
}

export function AdminPasswordSettingsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải cài đặt mật khẩu"
      className="space-y-6"
    >
      <AdminTopLoadingBar />

      <AdminPageHeaderSkeleton actionCount={0} />

      <Card className="max-w-xl gap-0 border border-border bg-card py-0 shadow-none">
        <CardHeader className="space-y-2 border-b border-border p-5 sm:p-6">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-full max-w-md" />
        </CardHeader>
        <CardContent className="space-y-4 p-5 sm:p-6">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-11 w-full" />
            </div>
          ))}
          <div className="pt-2">
            <Skeleton className="h-10 w-44 rounded-md" />
          </div>
        </CardContent>
      </Card>

      <span className="sr-only">Đang tải cài đặt mật khẩu...</span>
    </div>
  );
}

/**
 * Full-shell loading fallback rendered while `admin/(protected)/layout.tsx`
 * validates the admin session against PostgreSQL (e.g. cold entry or right after login).
 */
export function AdminShellFullSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải WAVE Admin Console"
      className="flex min-h-screen bg-[var(--wave-surface)] text-foreground"
    >
      {/* Desktop Sidebar Skeleton */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-background lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-4">
          <Skeleton className="size-8 rounded-md" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-2.5 w-24" />
          </div>
        </div>
        <div className="flex-1 space-y-1.5 p-3">
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <div className="border-t border-border p-3">
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-background px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-md lg:hidden" />
            <Skeleton className="h-4 w-36" />
          </div>
          <Skeleton className="h-8 w-28 rounded-full" />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          <AdminDashboardSkeleton />
        </main>
      </div>
    </div>
  );
}

/**
 * Matches `AdminAuthShell` for `/admin/login` and `/admin/register`.
 */
export function AdminAuthPageSkeleton({
  fieldCount = 2,
}: {
  fieldCount?: number;
}) {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="Đang tải trang xác thực Admin"
      className="flex min-h-screen flex-col items-center justify-center bg-[var(--wave-surface)] px-4 py-12"
    >
      <AdminTopLoadingBar />

      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="size-13 rounded-lg" />
          <Skeleton className="h-3.5 w-44" />
        </div>

        <Card className="gap-0 border border-border bg-card py-0 shadow-none">
          <CardHeader className="space-y-2 border-b border-border p-6">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-full" />
          </CardHeader>
          <CardContent className="space-y-4 p-6">
            {Array.from({ length: fieldCount }, (_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-11 w-full" />
              </div>
            ))}
            <Skeleton className="mt-2 h-11 w-full rounded-md" />
          </CardContent>
        </Card>

        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-3.5 w-40" />
        </div>
      </div>

      <span className="sr-only">Đang tải trang xác thực Admin...</span>
    </main>
  );
}

/**
 * Selects the exact layout-matched skeleton for any Admin destination pathname.
 * Used by `AdminShell` to provide instant (0ms) loading feedback on navigation
 * before dynamic Server Components finish streaming from PostgreSQL.
 */
export function AdminRouteSkeleton({ targetPath }: { targetPath: string }) {
  const path = targetPath.replace(/\/+$/, "") || "/";

  if (path === "/admin") {
    return <AdminDashboardSkeleton />;
  }
  if (path === "/admin/events") {
    return <AdminEventsListSkeleton />;
  }
  if (path === "/admin/events/new") {
    return <AdminEventFormSkeleton />;
  }
  if (/^\/admin\/events\/[^/]+\/edit$/.test(path)) {
    return <AdminEventFormSkeleton />;
  }
  if (/^\/admin\/events\/[^/]+\/form$/.test(path)) {
    return <AdminFormBuilderSkeleton />;
  }
  if (/^\/admin\/events\/[^/]+\/registrations$/.test(path)) {
    return <AdminRegistrationsSkeleton />;
  }
  if (/^\/admin\/events\/[^/]+\/checkin$/.test(path)) {
    return <AdminCheckInPageSkeleton />;
  }
  if (/^\/admin\/events\/[^/]+$/.test(path)) {
    return <AdminEventDetailSkeleton />;
  }
  if (path.startsWith("/admin/settings")) {
    return <AdminPasswordSettingsSkeleton />;
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang chuyển trang"
      className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-center"
    >
      <AdminTopLoadingBar />
      <div className="inline-flex items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground shadow-xs">
        <Loader2
          className="size-4 animate-spin text-primary"
          aria-hidden="true"
        />
        <span>Đang chuyển trang...</span>
      </div>
    </div>
  );
}
