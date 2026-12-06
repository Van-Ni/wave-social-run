"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CalendarX2 } from "lucide-react";
import { EventCard } from "@/components/public/event-card";
import { WAVE_EASE } from "@/components/public/motion-primitives";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/status-states";
import { Button } from "@/components/ui/button";
import type { PublicEventDto } from "@/services/registration.service";

type FilterTab = "all" | "upcoming" | "open" | "past";

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "upcoming", label: "Sắp diễn ra" },
  { id: "open", label: "Đang mở đăng ký" },
  { id: "past", label: "Đã diễn ra" },
];

export function PublicEventsCatalog({ events }: { events: PublicEventDto[] }) {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return events.filter((event) => {
      if (activeTab === "upcoming" && event.isPast) return false;
      if (
        activeTab === "open" &&
        event.registrationAvailability !== "OPEN"
      ) {
        return false;
      }
      if (activeTab === "past" && !event.isPast) return false;
      if (!normalized) return true;
      return (
        event.title.toLowerCase().includes(normalized) ||
        event.location.toLowerCase().includes(normalized) ||
        event.slug.toLowerCase().includes(normalized)
      );
    });
  }, [activeTab, events, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="Lọc sự kiện"
          className="flex flex-wrap gap-2"
        >
          {FILTER_TABS.map((tab) => (
            <Button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              variant={activeTab === tab.id ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Tìm theo tên sự kiện, địa điểm..."
          ariaLabel="Tìm kiếm sự kiện WAVE"
          className="w-full md:w-80"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarX2 className="size-5" aria-hidden="true" />}
          title={
            events.length === 0
              ? "Chưa có sự kiện nào được công khai"
              : "Không tìm thấy sự kiện phù hợp"
          }
          description={
            events.length === 0
              ? "Lịch các kỳ WAVE Social Run sắp tới sẽ sớm được công bố tại đây."
              : "Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm để xem các buổi WAVE Social Run khác."
          }
          action={
            events.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveTab("all");
                  setQuery("");
                }}
              >
                Đặt lại bộ lọc
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event, index) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -3 }}
              transition={{
                duration: 0.36,
                delay: Math.min(index * 0.05, 0.25),
                ease: WAVE_EASE,
              }}
            >
              <EventCard event={event} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
