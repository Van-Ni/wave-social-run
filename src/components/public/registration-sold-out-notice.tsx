"use client";

import { motion } from "framer-motion";
import { Calendar, ExternalLink, MapPin, TicketX } from "lucide-react";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { WAVE_EASE } from "@/components/public/motion-primitives";
import { WaveSocialLinks } from "@/components/public/wave-social-links";
import { Button } from "@/components/ui/button";
import { formatVietnamDateTime } from "@/lib/date";
import { isValidLocationMapUrl } from "@/lib/events";
import { WAVE_BRAND } from "@/lib/wave-brand";
import type { PublicEventDto } from "@/services/registration.service";

interface RegistrationSoldOutNoticeProps {
  event: PublicEventDto;
}

export function RegistrationSoldOutNotice({
  event,
}: RegistrationSoldOutNoticeProps) {
  const { locale } = useLandingLocale();
  const isEn = locale === "en";
  const hasValidMapUrl =
    Boolean(event.locationMapUrl) &&
    isValidLocationMapUrl(event.locationMapUrl ?? "");

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.32, ease: WAVE_EASE }}
      className="space-y-5 py-2 text-center"
    >
      <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-[var(--status-soldout-border)] bg-[var(--status-soldout-bg)] text-[var(--status-soldout-fg)]">
        <TicketX className="size-7" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-center">
          <span className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[var(--status-soldout-border)] bg-[var(--status-soldout-bg)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--status-soldout-fg)]">
            {isEn
              ? `Sold Out · ${event.capacity}/${event.capacity} Spots`
              : `Hết slot · ${event.capacity}/${event.capacity} suất`}
          </span>
        </div>

        <h3 className="font-display text-xl font-bold uppercase tracking-tight text-foreground sm:text-2xl">
          {isEn
            ? "All Spots Have Been Filled"
            : "Sự kiện đã hết suất đăng ký"}
        </h3>

        <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
          {isEn
            ? `Thank you for your interest in ${event.title}. All ${event.capacity} runner spots are full — follow WAVE channels below so you don't miss our next Social Run!`
            : `Cảm ơn bạn đã quan tâm đến ${event.title}. Toàn bộ ${event.capacity} suất tham gia đã được đăng ký hết — theo dõi cộng đồng WAVE bên dưới để không bỏ lỡ kỳ chạy tiếp theo nhé!`}
        </p>
      </div>

      <div className="space-y-2 rounded-lg border border-border bg-[var(--wave-surface)] p-4 text-left text-xs">
        <p className="font-mono-tabular flex items-center gap-2 font-medium text-foreground">
          <Calendar
            className="size-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>{formatVietnamDateTime(event.eventDate)}</span>
        </p>

        <div className="flex items-start gap-2 text-muted-foreground">
          <MapPin
            className="mt-0.5 size-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-medium text-foreground/90">{event.location}</p>
            {hasValidMapUrl && event.locationMapUrl ? (
              <a
                href={event.locationMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
              >
                <span>
                  {isEn ? "View on Google Maps" : "Xem trên Google Maps"}
                </span>
                <ExternalLink
                  className="size-3 shrink-0"
                  aria-hidden="true"
                />
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <Button asChild className="w-full sm:w-auto">
          <a
            href={WAVE_BRAND.social.instagram.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {isEn
              ? "Follow @wave.justwave for Next Run"
              : "Theo dõi @wave.justwave đón kỳ chạy tiếp theo"}
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </Button>

        <div className="flex flex-col items-center gap-2 pt-1">
          <p className="text-xs text-muted-foreground">
            {isEn
              ? "Join our community channels for early announcements"
              : "Tham gia các kênh cộng đồng WAVE để nhận thông báo sớm nhất"}
          </p>
          <WaveSocialLinks
            variant="on-light"
            iconOnly={false}
            className="flex-wrap justify-center"
          />
        </div>
      </div>
    </motion.div>
  );
}
