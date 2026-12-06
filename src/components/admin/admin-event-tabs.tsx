"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileSliders, LayoutList, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminEventTabs({ eventId }: { eventId: string }) {
  const pathname = usePathname();
  const base = `/admin/events/${eventId}`;

  const tabs = [
    { href: base, label: "Overview", icon: LayoutList, exact: true },
    { href: `${base}/form`, label: "Registration Form", icon: FileSliders, exact: false },
    { href: `${base}/registrations`, label: "Runners", icon: Users, exact: false },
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
              "inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors",
              isActive
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

