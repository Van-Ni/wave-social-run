"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  ChevronRight,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  User,
  X,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { AdminNavigationContext } from "@/components/admin/admin-navigation-context";
import { AdminRouteSkeleton } from "@/components/admin/admin-skeletons";
import { WAVE_EASE } from "@/components/public/motion-primitives";
import { WaveLogo } from "@/components/shared/wave-logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const ADMIN_NAV_ITEMS = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/admin/events",
    label: "Events",
    icon: CalendarDays,
    exact: false,
  },
  {
    href: "/admin/settings/password",
    label: "Settings",
    icon: Settings,
    exact: false,
    matchPrefix: "/admin/settings",
  },
] as const;

interface BreadcrumbItem {
  label: string;
  href?: string;
}

function buildBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length <= 1) {
    return [{ label: "Dashboard" }];
  }

  const crumbs: BreadcrumbItem[] = [{ label: "Admin", href: "/admin" }];

  if (segments[1] === "events") {
    crumbs.push({
      label: "Events",
      href: segments.length > 2 ? "/admin/events" : undefined,
    });

    if (segments[2] === "new") {
      crumbs.push({ label: "Tạo sự kiện" });
    } else if (segments[2]) {
      const eventBase = `/admin/events/${segments[2]}`;
      crumbs.push({
        label: "Chi tiết sự kiện",
        href: segments.length > 3 ? eventBase : undefined,
      });

      if (segments[3] === "edit") {
        crumbs.push({ label: "Chỉnh sửa" });
      } else if (segments[3] === "form") {
        crumbs.push({ label: "Registration Form" });
      } else if (segments[3] === "registrations") {
        crumbs.push({ label: "Runners" });
      } else if (segments[3] === "checkin") {
        crumbs.push({ label: "Check-in" });
      }
    }
  } else if (segments[1] === "settings") {
    crumbs.push({ label: "Settings", href: "/admin/settings/password" });
    if (segments[2] === "password") {
      crumbs.push({ label: "Đổi mật khẩu" });
    }
  }

  return crumbs;
}

export interface AdminShellUser {
  name: string;
  email: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0]!.slice(0, 1).toUpperCase();
  return `${parts[0]!.slice(0, 1)}${parts[parts.length - 1]!.slice(0, 1)}`.toUpperCase();
}

export function AdminShell({
  admin,
  children,
}: {
  admin: AdminShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  const startNavigation = useCallback((href: string) => {
    try {
      const url = new URL(href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) {
        setPendingPath(null);
        return;
      }
      setMobileOpen(false);
      setPendingPath(url.pathname);
    } catch {
      // Ignore malformed hrefs
    }
  }, []);

  // Synchronously resolve pendingPath to null on the very first render where
  // pathname matches the target, preventing any extra skeleton frame.
  const activePendingPath =
    pendingPath && pendingPath !== pathname ? pendingPath : null;

  // Clear pending navigation state whenever the committed route changes
  // (including redirects to a different path than originally clicked).
  useEffect(() => {
    setPendingPath(null);
  }, [pathname]);

  // Safety timeout so an aborted or failed navigation can never leave a stuck skeleton.
  useEffect(() => {
    if (!activePendingPath) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    const timer = window.setTimeout(() => {
      setPendingPath(null);
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [activePendingPath]);

  // Intercept internal link clicks at document capture level (covers Sidebar,
  // Event Tabs, Table links, AND Radix DropdownMenu portals) for 0ms skeleton feedback.
  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      // Ignore links clicked while editing inside Tiptap / contenteditable editors
      if (target.closest("[contenteditable='true'], .ProseMirror")) return;

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("aria-disabled") === "true" ||
        anchor.dataset.noNavLoading === "true"
      ) {
        return;
      }

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("javascript:")
      ) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;

      const currentUrl = new URL(window.location.href);
      if (url.pathname === currentUrl.pathname) {
        // If user clicked back to the currently active route while another route was pending,
        // cancel the pending skeleton cleanly.
        if (url.search === currentUrl.search) {
          setPendingPath(null);
        }
        return;
      }

      setMobileOpen(false);
      setPendingPath(url.pathname);
    }

    function handlePopState() {
      const nextPath = window.location.pathname;
      setMobileOpen(false);
      setPendingPath(nextPath);
    }

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const effectivePathname = activePendingPath ?? pathname;
  const breadcrumbs = buildBreadcrumbs(effectivePathname);
  const initials = getInitials(admin.name);

  const navContextValue = useMemo(
    () => ({ startNavigation, pendingPath: activePendingPath }),
    [startNavigation, activePendingPath],
  );

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setPendingPath("/admin/login");
    try {
      await signOut({ redirectTo: "/admin/login" });
    } catch {
      setLoggingOut(false);
      setPendingPath(null);
    }
  }

  function renderNavItems(isCompact: boolean, onNavigate?: () => void) {
    return (
      <nav aria-label="Điều hướng quản trị" className="space-y-1 p-3">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? effectivePathname === item.href
            : effectivePathname.startsWith(
                "matchPrefix" in item ? item.matchPrefix : item.href,
              );

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCompact ? item.label : undefined}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors",
                isActive
                  ? "bg-[var(--wave-tide)] text-white"
                  : "text-foreground/75 hover:bg-muted hover:text-foreground",
                isCompact && "justify-center px-0",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {!isCompact ? <span>{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <AdminNavigationContext.Provider value={navContextValue}>
      <div className="flex min-h-screen bg-[var(--wave-surface)] text-foreground">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-background transition-[width] duration-150 lg:flex",
          collapsed ? "w-[68px]" : "w-60",
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-border px-3",
            collapsed ? "justify-center" : "justify-between px-4",
          )}
        >
          <Link
            href="/admin"
            className="flex items-center gap-2.5 overflow-hidden"
            aria-label="WAVE Admin Dashboard"
          >
            <WaveLogo variant="tile" size="sm" />
            {!collapsed ? (
              <div className="min-w-0">
                <p className="font-display truncate text-sm font-bold uppercase tracking-wider text-foreground">
                  WAVE Hub
                </p>
                <p className="text-[11px] font-medium text-muted-foreground">
                  Admin Console
                </p>
              </div>
            ) : null}
          </Link>

          {!collapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setCollapsed(true)}
              aria-label="Thu gọn thanh bên"
            >
              <PanelLeftClose className="size-4" />
            </Button>
          ) : null}
        </div>

        <div className="flex-1">{renderNavItems(collapsed)}</div>

        <div className="border-t border-border p-3">
          {collapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setCollapsed(false)}
              aria-label="Mở rộng thanh bên"
              className="mx-auto flex"
            >
              <PanelLeftOpen className="size-4" />
            </Button>
          ) : (
            <Link
              href="/"
              className="flex min-h-9 items-center justify-between rounded-md border border-border px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <span>Xem Runner Portal</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile / Tablet Sidebar Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menu quản trị"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/45"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.26, ease: WAVE_EASE }}
              className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-border bg-background"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <WaveLogo variant="tile" size="sm" />
                  <div>
                    <p className="font-display text-sm font-bold uppercase tracking-wider">
                      WAVE Hub
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Admin Console
                    </p>
                  </div>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Đóng menu"
                >
                  <X className="size-4" />
                </Button>
              </div>
              <div className="flex-1">
                {renderNavItems(false, () => setMobileOpen(false))}
              </div>
              <div className="border-t border-border p-3">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-10 items-center justify-between rounded-md border border-border px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <span>Xem Runner Portal</span>
                  <ExternalLink className="size-3.5" />
                </Link>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main Content Wrapper */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-background px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu quản trị"
            >
              <Menu className="size-5" />
            </Button>

            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-sm"
            >
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <span
                    key={`${crumb.label}-${index}`}
                    className="flex min-w-0 items-center gap-1.5"
                  >
                    {index > 0 ? (
                      <ChevronRight
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    ) : null}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="truncate font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="truncate font-semibold text-foreground">
                        {crumb.label}
                      </span>
                    )}
                  </span>
                );
              })}
            </nav>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2 rounded-full pl-2 pr-3"
                aria-label="Menu tài khoản Admin"
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-[var(--wave-tide)] text-[11px] font-bold text-white">
                  {initials}
                </span>
                <span className="hidden max-w-32 truncate text-xs font-semibold sm:inline">
                  {admin.name}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-0.5">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {admin.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {admin.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/admin/settings/password">
                  <KeyRound className="size-4" />
                  Đổi mật khẩu
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/">
                  <User className="size-4" />
                  Xem trang công khai
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={loggingOut}
                onSelect={(event) => {
                  event.preventDefault();
                  void handleLogout();
                }}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                {loggingOut ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogOut className="size-4" />
                )}
                {loggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {activePendingPath ? (
            <AdminRouteSkeleton targetPath={activePendingPath} />
          ) : null}
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: WAVE_EASE }}
            className={activePendingPath ? "hidden" : undefined}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
    </AdminNavigationContext.Provider>
  );
}

