"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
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
import {
  SOCIAL_RUN_GALLERY_FRAMES,
  type MockSocialRunHighlight,
  type SocialRunGalleryFrame,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { WAVE_BRAND } from "@/lib/wave-brand";

const COVER_THEME_CLASSES: Record<MockSocialRunHighlight["theme"], string> = {
  tide: "bg-[var(--wave-tide)] text-white",
  ink: "bg-[var(--wave-ink)] text-white",
  cobalt: "bg-[#0022A8] text-white",
  slate: "bg-[#161D2F] text-white",
};

function GalleryReelCard({
  frame,
  locale,
  photoSlotLabel,
}: {
  frame: SocialRunGalleryFrame;
  locale: "vi" | "en";
  photoSlotLabel: string;
}) {
  const caption = locale === "en" ? frame.captionEn : frame.captionVi;

  return (
    <figure className="group relative aspect-[16/10] w-[270px] shrink-0 overflow-hidden rounded-xl border border-border bg-card shadow-xs sm:w-[330px] md:w-[370px]">
      {frame.imageSrc ? (
        <>
          <Image
            src={frame.imageSrc}
            alt={frame.imageAlt}
            fill
            sizes="(max-width: 640px) 270px, (max-width: 768px) 330px, 370px"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#061133]/85 via-[#061133]/20 to-transparent"
          />
          <figcaption className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 text-white">
            <span className="font-mono-tabular w-fit rounded border border-white/30 bg-[var(--wave-tide)]/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em]">
              {frame.edition}
            </span>
            <p className="text-sm font-bold leading-snug">{caption}</p>
            <p className="flex items-center gap-1 text-[11px] text-white/80">
              <MapPin className="size-3 shrink-0" aria-hidden="true" />
              <span>{frame.location}</span>
            </p>
          </figcaption>
        </>
      ) : (
        <div
          className={cn(
            "relative flex h-full w-full flex-col justify-between p-4 transition-transform duration-500 ease-out group-hover:scale-[1.03]",
            COVER_THEME_CLASSES[frame.theme],
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-white/10 blur-2xl"
          />
          <div className="relative flex items-center justify-between gap-2">
            <span className="font-mono-tabular rounded border border-white/25 bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em]">
              {frame.edition}
            </span>
            <WaveLogo variant="white" size="sm" />
          </div>

          <figcaption className="relative space-y-1">
            <p className="font-display text-base font-bold leading-snug">
              {caption}
            </p>
            <div className="flex items-center justify-between gap-2 text-[11px] text-white/75">
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="size-3 shrink-0" aria-hidden="true" />
                {frame.location}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-white/65">
                <Camera className="size-3" aria-hidden="true" />
                {photoSlotLabel}
              </span>
            </div>
          </figcaption>
        </div>
      )}
    </figure>
  );
}

export function SocialRunsShowcase({
  runs,
}: {
  runs: MockSocialRunHighlight[];
}) {
  const { locale, copy } = useLandingLocale();
  const s = copy.showcase;
  const localizedMap = s.runs as Record<string, LocalizedSocialRunCopy>;
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const scrollGlideX = useTransform(scrollYProgress, [0, 1], [24, -48]);

  const photoSlotLabel = locale === "en" ? "Photo updating" : "Đang cập nhật ảnh";

  return (
    <section
      ref={sectionRef}
      id="social-runs"
      className="scroll-mt-16 overflow-x-clip border-t border-border bg-[var(--wave-surface)] py-14 sm:py-16 md:py-20"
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
      </div>

      {/* Continuous Rolling Photo Strip + Scroll-Linked Glide */}
      <Reveal delay={0.08} className="mt-8">
        <div
          className="wave-marquee-group relative overflow-hidden py-2"
          aria-label="WAVE Social Run photo highlights reel"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[var(--wave-surface)] to-transparent sm:w-20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[var(--wave-surface)] to-transparent sm:w-20"
          />

          <motion.div
            style={prefersReducedMotion ? undefined : { x: scrollGlideX }}
            className="will-change-transform"
          >
            <div className="wave-marquee-track">
              {/* Primary set */}
              <div className="flex shrink-0 gap-4 pr-4 sm:gap-5 sm:pr-5">
                {SOCIAL_RUN_GALLERY_FRAMES.map((frame) => (
                  <GalleryReelCard
                    key={frame.id}
                    frame={frame}
                    locale={locale}
                    photoSlotLabel={photoSlotLabel}
                  />
                ))}
              </div>
              {/* Seamless duplicate set for infinite rolling loop */}
              <div
                aria-hidden="true"
                className="flex shrink-0 gap-4 pr-4 sm:gap-5 sm:pr-5"
              >
                {SOCIAL_RUN_GALLERY_FRAMES.map((frame) => (
                  <GalleryReelCard
                    key={`${frame.id}-clone`}
                    frame={frame}
                    locale={locale}
                    photoSlotLabel={photoSlotLabel}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </Reveal>

      {/* Social Run Event Cards */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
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
