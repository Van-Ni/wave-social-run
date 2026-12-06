"use client";

import { EventDetailFormPreview } from "@/components/public/event-detail-form-preview";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { Reveal } from "@/components/public/motion-primitives";
import type { MockEvent } from "@/lib/mock-data";

export function HomepageRegistrationSection({
  featuredEvent,
}: {
  featuredEvent: MockEvent;
}) {
  const { copy } = useLandingLocale();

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
          <EventDetailFormPreview event={featuredEvent} />
        </Reveal>
      </div>
    </section>
  );
}
