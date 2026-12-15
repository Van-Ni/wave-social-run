"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarClock, ExternalLink } from "lucide-react";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { Reveal, WAVE_EASE } from "@/components/public/motion-primitives";
import { PublicRegistrationForm } from "@/components/public/public-registration-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatVietnamDate } from "@/lib/date";
import { isValidLocationMapUrl } from "@/lib/events";
import { WAVE_SECTION_ARRIVED_EVENT } from "@/lib/smooth-scroll";
import { cn } from "@/lib/utils";
import { WAVE_BRAND } from "@/lib/wave-brand";
import type { PublicEventDto } from "@/services/registration.service";

export function HomepageRegistrationSection({
  featuredEvent,
}: {
  featuredEvent: PublicEventDto | null;
}) {
  const { locale, copy } = useLandingLocale();
  const isEn = locale === "en";
  const prefersReducedMotion = useReducedMotion();
  const formWrapperRef = useRef<HTMLDivElement>(null);
  const [arrivedPulse, setArrivedPulse] = useState(false);

  useEffect(() => {
    let resetTimer: number | null = null;

    function triggerArrivalFeedback() {
      setArrivedPulse(true);
      if (resetTimer !== null) {
        window.clearTimeout(resetTimer);
      }
      resetTimer = window.setTimeout(() => {
        setArrivedPulse(false);
      }, 950);

      // Gently focus the first text input on desktop pointers without causing a jump
      if (window.matchMedia("(pointer: fine)").matches) {
        const firstInput = formWrapperRef.current?.querySelector<HTMLInputElement>(
          "input:not([disabled]):not([type='hidden']):not([tabindex='-1'])",
        );
        firstInput?.focus({ preventScroll: true });
      }
    }

    function handleSectionArrived(event: Event) {
      const customEvent = event as CustomEvent<{ id?: string }>;
      if (customEvent.detail?.id === "register-now") {
        triggerArrivalFeedback();
      }
    }

    window.addEventListener(WAVE_SECTION_ARRIVED_EVENT, handleSectionArrived);
    return () => {
      window.removeEventListener(
        WAVE_SECTION_ARRIVED_EVENT,
        handleSectionArrived,
      );
      if (resetTimer !== null) {
        window.clearTimeout(resetTimer);
      }
    };
  }, []);

  return (
    <section
      id="register-now"
      className="scroll-mt-16 bg-background py-14 sm:py-16 md:py-20"
    >
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        <Reveal className="mb-8 space-y-2 text-center">
          <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-primary">
            {copy.registration.eyebrow}
            {featuredEvent
              ? ` · ${formatVietnamDate(featuredEvent.eventDate)}`
              : ""}
          </p>
          <h2 className="text-3xl font-bold uppercase tracking-tight text-foreground sm:text-4xl">
            {copy.registration.heading}
          </h2>
          {featuredEvent ? (
            <p className="text-sm text-muted-foreground sm:text-base">
              5KM ·{" "}
              {featuredEvent.locationMapUrl &&
              isValidLocationMapUrl(featuredEvent.locationMapUrl) ? (
                <a
                  href={featuredEvent.locationMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-foreground/85 underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  <span>{featuredEvent.location}</span>
                  <ExternalLink
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                </a>
              ) : (
                featuredEvent.location
              )}
            </p>
          ) : null}
        </Reveal>

        <Reveal delay={0.08}>
          <motion.div
            ref={formWrapperRef}
            animate={
              arrivedPulse && !prefersReducedMotion
                ? { scale: [1, 1.014, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.65, ease: WAVE_EASE }}
            className={cn(
              "rounded-xl transition-shadow duration-500",
              arrivedPulse &&
                "ring-2 ring-primary/50 shadow-lg shadow-[#0036FF]/15",
            )}
          >
            {featuredEvent ? (
              <PublicRegistrationForm
                event={featuredEvent}
                idPrefix="home-reg"
                scrollSectionId="register-now"
              />
            ) : (
              <Card className="border border-border bg-card shadow-none">
                <CardContent className="space-y-4 p-8 text-center">
                  <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[var(--wave-tide-soft)] text-primary">
                    <CalendarClock className="size-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold uppercase tracking-tight text-foreground">
                      {isEn
                        ? "No Published Event Yet"
                        : "Chưa có sự kiện đang mở công khai"}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {isEn
                        ? "Check back soon or follow @wave.justwave for our next WAVE Social Run registration link."
                        : "Ban tổ chức sẽ sớm công bố sự kiện WAVE Social Run tiếp theo. Hãy theo dõi @wave.justwave để không bỏ lỡ nhé!"}
                    </p>
                  </div>
                  <Button asChild variant="outline">
                    <a
                      href={WAVE_BRAND.social.instagram.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Instagram @wave.justwave
                      <ExternalLink className="size-4" />
                    </a>
                  </Button>
                </CardContent>
              </Card>
            )}
          </motion.div>
        </Reveal>
      </div>
    </section>
  );
}
