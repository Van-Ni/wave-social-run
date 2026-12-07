"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ClipboardCheck, FileSliders, LayoutList, Users } from "lucide-react";
import { WAVE_EASE } from "@/components/public/motion-primitives";
import { cn } from "@/lib/utils";

export function AdminEventTabs({ eventId }: { eventId: string }) {
  const pathname = usePathname();
  const base = `/admin/events/${eventId}`;

  const tabs = [
    { href: base, label: "Overview", icon: LayoutList, exact: true },
    {
      href: `${base}/form`,
      label: "Registration Form",
      icon: FileSliders,
      exact: false,
    },
    {
      href: `${base}/registrations`,
      label: "Runners",
      icon: Users,
      exact: false,
    },
    {
      href: `${base}/checkin`,
      label: "Check-in",
      icon: ClipboardCheck,
      exact: false,
    },
  ] as const;

  return (
    <nav
      aria-label="Quản lý trong sự kiện"
      className="mb-6 flex overflow-x-auto border-b border-border"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.exact
          ? pathname === tab.href
          : pathname.startsWith(tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors",
              isActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {tab.label}
            {isActive ? (
              <motion.span
                layoutId="admin-event-tab-indicator"
                transition={{ duration: 0.25, ease: WAVE_EASE }}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-primary"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
