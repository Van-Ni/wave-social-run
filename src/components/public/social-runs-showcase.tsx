"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, Camera, MapPin } from "lucide-react";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
  WAVE_EASE,
} from "@/components/public/motion-primitives";
import { WaveSocialLinks } from "@/components/public/wave-social-links";
import { WaveLogo } from "@/components/shared/wave-logo";
import { Button } from "@/components/ui/button";
import type { LocalizedSocialRunCopy } from "@/lib/landing-i18n";
import type { MockSocialRunHighlight } from "@/lib/mock-data";
import { WAVE_BRAND } from "@/lib/wave-brand";
import { cn } from "@/lib/utils";

const COVER_THEME_CLASSES: Record<MockSocialRunHighlight["theme"], string> = {
  tide: "bg-[var(--wave-tide)] text-white",
  ink: "bg-[var(--wave-ink)] text-white",
  cobalt: "bg-[#0022A8] text-white",
  slate: "bg-[#161D2F] text-white",
};

export function SocialRunsShowcase({
  runs,
}: {
  runs: MockSocialRunHighlight[];
}) {
  const { copy } = useLandingLocale();
  const s = copy.showcase;
  const localizedMap = s.runs as Record<string, LocalizedSocialRunCopy>;

  return (
    <section
      id="social-runs"
      className="scroll-mt-16 border-t border-border bg-[var(--wave-surface)] py-14 sm:py-16 md:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-primary">
              {s.eyebrow}
            </p>
            <h2 className="text-3xl font-bold uppercase tracking-tight text-foreground sm:text-4xl">
              {s.heading}
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              {s.description}
            </p>
          </div>

          <Button asChild variant="outline" size="sm" className="w-fit">
            <a
              href={WAVE_BRAND.social.instagram.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {s.morePhotos}
              <ArrowUpRight className="size-4" />
            </a>
          </Button>
        </Reveal>

        <StaggerGroup className="mt-8 grid gap-6 sm:grid-cols-2">
          {runs.map((run) => {
            const loc = localizedMap[run.id];
            const title = loc?.title ?? run.title;
            const location = loc?.location ?? run.location;
            const summary = loc?.summary ?? run.summary;
            const photoLabel = loc?.photoLabel ?? "Social Run Gallery";

            return (
              <StaggerItem key={run.id}>
                <motion.article
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.22, ease: WAVE_EASE }}
                  className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-foreground/25"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border">
                    {run.imageSrc ? (
                      <Image
                        src={run.imageSrc}
                        alt={run.imageAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, 50vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div
                        className={cn(
                          "relative flex h-full w-full flex-col justify-between p-5 transition-transform duration-500 ease-out group-hover:scale-[1.03]",
                          COVER_THEME_CLASSES[run.theme],
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular rounded border border-white/25 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.16em]">
                            {run.edition} · {run.dateLabel}
                          </span>
                          <WaveLogo variant="white" size="sm" />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex flex-wrap gap-1.5">
                            {run.distances.map((distance) => (
                              <span
                                key={distance}
                                className="font-mono-tabular rounded border border-white/25 px-2 py-0.5 text-[11px] font-semibold"
                              >
                                {distance}
                              </span>
                            ))}
                          </div>
                          <p className="font-display text-xl font-bold uppercase tracking-tight sm:text-2xl">
                            {title}
                          </p>
                          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                            <Camera className="size-3.5" aria-hidden="true" />
                            <span>{photoLabel}</span>
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between space-y-3 p-5">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-bold tracking-tight text-foreground">
                          {title}
                        </h3>
                        <span className="font-mono-tabular text-xs font-semibold text-muted-foreground">
                          {run.dateLabel}
                        </span>
                      </div>
                      <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
                        <MapPin
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{location}</span>
                      </p>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {summary}
                      </p>
                    </div>
                  </div>
                </motion.article>
              </StaggerItem>
            );
          })}
        </StaggerGroup>

        <Reveal delay={0.1}>
          <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-lg border border-border bg-background p-6 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-primary">
                {s.joinEyebrow}
              </p>
              <p className="text-base font-bold text-foreground">
                {s.joinHeadline}
              </p>
            </div>
            <WaveSocialLinks variant="on-light" iconOnly />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
