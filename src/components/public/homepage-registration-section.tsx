"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EventDetailFormPreview } from "@/components/public/event-detail-form-preview";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { Reveal, WAVE_EASE } from "@/components/public/motion-primitives";
import type { MockEvent } from "@/lib/mock-data";
import { WAVE_SECTION_ARRIVED_EVENT } from "@/lib/smooth-scroll";
import { cn } from "@/lib/utils";

export function HomepageRegistrationSection({
  featuredEvent,
}: {
  featuredEvent: MockEvent;
}) {
  const { copy } = useLandingLocale();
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
          "input:not([disabled]):not([type='hidden'])",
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
            {copy.registration.eyebrow} · {featuredEvent.edition}
          </p>
          <h2 className="text-3xl font-bold uppercase tracking-tight text-foreground sm:text-4xl">
            {copy.registration.heading}
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            {featuredEvent.distances.join(" · ")} · {copy.countdown.location}
          </p>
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
            <EventDetailFormPreview event={featuredEvent} />
          </motion.div>
        </Reveal>
      </div>
    </section>
  );
}
