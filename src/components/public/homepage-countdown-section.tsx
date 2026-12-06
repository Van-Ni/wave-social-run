"use client";

import { ArrowDown, Calendar, ExternalLink, MapPin } from "lucide-react";
import { EventCountdown } from "@/components/public/event-countdown";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { Reveal } from "@/components/public/motion-primitives";
import { Button } from "@/components/ui/button";
import { formatVietnamDateTime } from "@/lib/date";
import type { MockEvent } from "@/lib/mock-data";
import { smoothScrollToSection } from "@/lib/smooth-scroll";

export function HomepageCountdownSection({
  featuredEvent,
}: {
  featuredEvent: MockEvent;
}) {
  const { copy } = useLandingLocale();

  return (
    <section
      id="countdown"
      className="border-b border-border bg-[var(--wave-tide)] py-14 text-white sm:py-16 md:py-20"
    >
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <Reveal>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-mono-tabular rounded border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-white">
              Next Social Run · {featuredEvent.edition}
            </span>
            {featuredEvent.distances.map((distance) => (
              <span
                key={distance}
                className="font-mono-tabular rounded border border-white/25 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white"
              >
                {distance}
              </span>
            ))}
          </div>

          <h2 className="font-display mt-4 text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            {featuredEvent.title}
          </h2>
        </Reveal>

        <div className="mx-auto mt-8 max-w-xl">
          <EventCountdown
            targetDateUtc={featuredEvent.eventDateUtc}
            label={copy.countdown.label}
            onDark
          />
        </div>

        <Reveal delay={0.14}>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 text-sm text-white/90 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
            <span className="font-mono-tabular inline-flex items-center gap-2 font-medium">
              <Calendar
                className="size-4 shrink-0 text-white/75"
                aria-hidden="true"
              />
              {copy.countdown.sundayPrefix},{" "}
              {formatVietnamDateTime(featuredEvent.eventDateUtc)} (ICT)
            </span>
            <span className="inline-flex items-center gap-2 font-medium">
              <MapPin
                className="size-4 shrink-0 text-white/75"
                aria-hidden="true"
              />
              <span>{copy.countdown.location}</span>
            </span>
            {featuredEvent.mapUrl ? (
              <a
                href={featuredEvent.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4 hover:text-white/80"
              >
                {copy.countdown.googleMaps}
                <ExternalLink className="size-3.5" />
              </a>
            ) : null}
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
