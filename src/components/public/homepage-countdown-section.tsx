"use client";

import { ArrowDown, Calendar, ExternalLink, MapPin } from "lucide-react";
import { EventCountdown } from "@/components/public/event-countdown";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { Reveal } from "@/components/public/motion-primitives";
import { Button } from "@/components/ui/button";
import {
  buildGoogleCalendarEventUrl,
  formatVietnamDate,
  formatVietnamDateTime,
} from "@/lib/date";
import { isValidLocationMapUrl } from "@/lib/events";
import { smoothScrollToSection } from "@/lib/smooth-scroll";
import { WAVE_BRAND } from "@/lib/wave-brand";
import type { PublicEventDto } from "@/services/registration.service";

export function HomepageCountdownSection({
  featuredEvent,
}: {
  featuredEvent: PublicEventDto | null;
}) {
  const { locale, copy } = useLandingLocale();
  const isEn = locale === "en";

  if (!featuredEvent) {
    return (
      <section
        id="countdown"
        className="border-b border-border bg-[var(--wave-tide)] py-14 text-white sm:py-16 md:py-20"
      >
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <Reveal>
            <span className="font-mono-tabular inline-block rounded border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-white">
              WAVE Social Run · Da Nang
            </span>
            <h2 className="font-display mt-4 text-3xl font-bold uppercase tracking-tight sm:text-4xl">
              {isEn
                ? "Next Social Run Coming Soon"
                : "Kỳ WAVE Social Run tiếp theo sắp công bố"}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/85 sm:text-base">
              {isEn
                ? "Follow @wave.justwave for the official date, route, and opening time of our next monthly 5KM Social Run."
                : "Theo dõi @wave.justwave để nhận lịch chạy chính thức và thời gian mở cổng đăng ký của kỳ Social Run tiếp theo tại Đà Nẵng."}
            </p>
            <div className="mt-7">
              <Button asChild variant="foam" size="lg">
                <a
                  href={WAVE_BRAND.social.instagram.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Instagram @wave.justwave
                  <ExternalLink className="size-4" />
                </a>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    );
  }

  return (
    <section
      id="countdown"
      className="border-b border-border bg-[var(--wave-tide)] py-14 text-white sm:py-16 md:py-20"
    >
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <Reveal>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-mono-tabular rounded border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-white">
              Next Social Run · {formatVietnamDate(featuredEvent.eventDate)}
            </span>
            <span className="font-mono-tabular rounded border border-white/25 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
              5KM
            </span>
          </div>

          <h2 className="font-display mt-4 text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            {featuredEvent.title}
          </h2>
        </Reveal>

        <div className="mx-auto mt-8 max-w-xl">
          <EventCountdown
            targetDateUtc={featuredEvent.eventDate}
            label={copy.countdown.label}
            onDark
          />
        </div>

        <Reveal delay={0.14}>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 text-sm text-white/90 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
            <a
              href={buildGoogleCalendarEventUrl({
                title: featuredEvent.title,
                startDate: featuredEvent.eventDate,
                location: featuredEvent.location,
                details: [
                  featuredEvent.description?.trim().slice(0, 600),
                  featuredEvent.locationMapUrl &&
                  isValidLocationMapUrl(featuredEvent.locationMapUrl)
                    ? `Google Maps: ${featuredEvent.locationMapUrl}`
                    : null,
                  `WAVE Danang (${WAVE_BRAND.social.instagram.href})`,
                ]
                  .filter(Boolean)
                  .join("\n\n"),
              })}
              target="_blank"
              rel="noopener noreferrer"
              title={
                isEn ? "Add to Google Calendar" : "Thêm vào Google Calendar"
              }
              aria-label={
                isEn
                  ? `Add ${featuredEvent.title} (${formatVietnamDateTime(featuredEvent.eventDate)}) to Google Calendar`
                  : `Thêm ${featuredEvent.title} (${formatVietnamDateTime(featuredEvent.eventDate)}) vào Google Calendar`
              }
              className="font-mono-tabular inline-flex items-center gap-2 font-medium underline-offset-4 transition-opacity hover:underline hover:opacity-90"
            >
              <Calendar
                className="size-4 shrink-0 text-white/75"
                aria-hidden="true"
              />
              <span>{formatVietnamDateTime(featuredEvent.eventDate)}</span>
              <ExternalLink
                className="size-3.5 shrink-0 text-white/75"
                aria-hidden="true"
              />
            </a>
            {featuredEvent.locationMapUrl &&
            isValidLocationMapUrl(featuredEvent.locationMapUrl) ? (
              <a
                href={featuredEvent.locationMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-medium underline-offset-4 transition-opacity hover:underline hover:opacity-90"
              >
                <MapPin
                  className="size-4 shrink-0 text-white/75"
                  aria-hidden="true"
                />
                <span>{featuredEvent.location}</span>
                <ExternalLink
                  className="size-3.5 shrink-0 text-white/75"
                  aria-hidden="true"
                />
              </a>
            ) : (
              <span className="inline-flex items-center gap-2 font-medium">
                <MapPin
                  className="size-4 shrink-0 text-white/75"
                  aria-hidden="true"
                />
                <span>{featuredEvent.location}</span>
              </span>
            )}
          </div>

          <div className="mt-8">
            <Button asChild variant="foam" size="lg">
              <a
                href="#register-now"
                onClick={(event) => {
                  if (smoothScrollToSection("register-now")) {
                    event.preventDefault();
                  }
                }}
              >
                {copy.countdown.cta}
                <ArrowDown className="size-4" />
              </a>
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
