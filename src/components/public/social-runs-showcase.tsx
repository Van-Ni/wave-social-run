"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion, type PanInfo } from "framer-motion";
import {
  ArrowUpRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import {
  Reveal,
  WAVE_EASE,
} from "@/components/public/motion-primitives";
import { WaveSocialLinks } from "@/components/public/wave-social-links";
import { WaveLogo } from "@/components/shared/wave-logo";
import { Button } from "@/components/ui/button";
import {
  SOCIAL_RUN_GALLERY_FRAMES,
  type SocialRunGalleryFrame,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { WAVE_BRAND } from "@/lib/wave-brand";

const COVER_THEME_CLASSES: Record<SocialRunGalleryFrame["theme"], string> = {
  tide: "bg-[var(--wave-tide)] text-white",
  ink: "bg-[var(--wave-ink)] text-white",
  cobalt: "bg-[#0022A8] text-white",
  slate: "bg-[#161D2F] text-white",
};

const AUTOPLAY_INTERVAL_MS = 4500;
const CARD_GAP_PX = 20;

function GalleryReelCard({
  frame,
  locale,
  photoSlotLabel,
  isActive,
  onSelect,
}: {
  frame: SocialRunGalleryFrame;
  locale: "vi" | "en";
  photoSlotLabel: string;
  isActive: boolean;
  onSelect: () => void;
}) {
  const caption = locale === "en" ? frame.captionEn : frame.captionVi;

  return (
    <motion.figure
      onClick={onSelect}
      animate={{
        scale: isActive ? 1 : 0.975,
        opacity: isActive ? 1 : 0.88,
      }}
      whileHover={{ y: -4, opacity: 1 }}
      transition={{ duration: 0.32, ease: WAVE_EASE }}
      className={cn(
        "group relative aspect-[16/10] w-[285px] shrink-0 cursor-pointer select-none overflow-hidden rounded-xl border bg-card transition-shadow duration-300 sm:w-[360px] lg:w-[410px]",
        isActive
          ? "border-primary/70 shadow-md shadow-[#0036FF]/10 ring-1 ring-primary/25"
          : "border-border shadow-xs hover:border-foreground/30",
      )}
    >
      {frame.imageSrc ? (
        <>
          <Image
            src={frame.imageSrc}
            alt={frame.imageAlt}
            fill
            draggable={false}
            sizes="(max-width: 640px) 285px, (max-width: 1024px) 360px, 410px"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#061133]/88 via-[#061133]/25 to-transparent"
          />
          <figcaption className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 text-white sm:p-5">
            <span className="font-mono-tabular w-fit rounded border border-white/30 bg-[var(--wave-tide)]/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em]">
              {frame.edition}
            </span>
            <p className="text-sm font-bold leading-snug sm:text-base">
              {caption}
            </p>
            <p className="flex items-center gap-1 text-[11px] text-white/85">
              <MapPin className="size-3 shrink-0" aria-hidden="true" />
              <span>{frame.location}</span>
            </p>
          </figcaption>
        </>
      ) : (
        <div
          className={cn(
            "relative flex h-full w-full flex-col justify-between p-4 transition-transform duration-500 ease-out group-hover:scale-[1.02] sm:p-5",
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

          <figcaption className="relative space-y-1.5">
            <p className="font-display text-base font-bold leading-snug sm:text-lg">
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
    </motion.figure>
  );
}

export function SocialRunsShowcase() {
  const { locale, copy } = useLandingLocale();
  const s = copy.showcase;
  const prefersReducedMotion = useReducedMotion();

  const totalFrames = SOCIAL_RUN_GALLERY_FRAMES.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const firstCardRef = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState({
    stepPx: 380,
    maxOffset: 0,
  });

  const measureCarousel = useCallback(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const firstCard = firstCardRef.current;
    if (!viewport || !track || !firstCard) return;

    const cardWidth = firstCard.getBoundingClientRect().width;
    const maxOffset = Math.max(0, track.scrollWidth - viewport.clientWidth);
    setMetrics({
      stepPx: cardWidth + CARD_GAP_PX,
      maxOffset,
    });
  }, []);

  useEffect(() => {
    measureCarousel();
    window.addEventListener("resize", measureCarousel);
    return () => window.removeEventListener("resize", measureCarousel);
  }, [measureCarousel]);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalFrames);
  }, [totalFrames]);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalFrames) % totalFrames);
  }, [totalFrames]);

  // Smooth auto-advance paused when hovering, dragging, or prefers-reduced-motion
  useEffect(() => {
    if (prefersReducedMotion || isPaused) return;
    const timer = window.setInterval(handleNext, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isPaused, handleNext]);

  const targetX = -Math.min(activeIndex * metrics.stepPx, metrics.maxOffset);

  function handleDragEnd(
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) {
    const swipeThreshold = 45;
    if (info.offset.x < -swipeThreshold || info.velocity.x < -250) {
      handleNext();
    } else if (info.offset.x > swipeThreshold || info.velocity.x > 250) {
      handlePrev();
    }
  }

  const photoSlotLabel =
    locale === "en" ? "Photo updating" : "Đang cập nhật ảnh";
  const prevLabel = locale === "en" ? "Previous photo" : "Ảnh trước";
  const nextLabel = locale === "en" ? "Next photo" : "Ảnh tiếp theo";

  return (
    <section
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

        {/* Interactive Photo Carousel with Prev / Next + Swipe + Smooth Animation */}
        <Reveal delay={0.08} className="mt-8">
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="WAVE Social Run photo highlights"
            tabIndex={0}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") {
                event.preventDefault();
                handleNext();
              } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                handlePrev();
              }
            }}
            className="space-y-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {/* Carousel Viewport */}
            <div ref={viewportRef} className="relative overflow-hidden py-1.5">
              <motion.div
                ref={trackRef}
                drag={prefersReducedMotion ? false : "x"}
                dragConstraints={{
                  left: -metrics.maxOffset - 24,
                  right: 24,
                }}
                dragElastic={0.14}
                onDragStart={() => setIsPaused(true)}
                onDragEnd={(event, info) => {
                  handleDragEnd(event, info);
                  setIsPaused(false);
                }}
                animate={{ x: targetX }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.58, ease: WAVE_EASE }
                }
                className="flex cursor-grab gap-5 active:cursor-grabbing will-change-transform"
              >
                {SOCIAL_RUN_GALLERY_FRAMES.map((frame, index) => (
                  <div
                    key={frame.id}
                    ref={index === 0 ? firstCardRef : undefined}
                    className="shrink-0"
                  >
                    <GalleryReelCard
                      frame={frame}
                      locale={locale}
                      photoSlotLabel={photoSlotLabel}
                      isActive={index === activeIndex}
                      onSelect={() => setActiveIndex(index)}
                    />
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Carousel Controls: Dots + Counter + Prev / Next */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {SOCIAL_RUN_GALLERY_FRAMES.map((frame, index) => {
                  const isCurrent = index === activeIndex;
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      aria-label={`Slide ${index + 1} / ${totalFrames}`}
                      aria-current={isCurrent ? "true" : undefined}
                      onClick={() => setActiveIndex(index)}
                      className={cn(
                        "relative h-2 overflow-hidden rounded-full transition-all duration-300",
                        isCurrent
                          ? "w-8 bg-primary/25"
                          : "w-2 bg-border hover:bg-muted-foreground/50",
                      )}
                    >
                      {isCurrent ? (
                        <motion.span
                          key={`progress-${activeIndex}-${isPaused ? "paused" : "run"}`}
                          initial={{ scaleX: isPaused || prefersReducedMotion ? 1 : 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration:
                              isPaused || prefersReducedMotion
                                ? 0
                                : AUTOPLAY_INTERVAL_MS / 1000,
                            ease: "linear",
                          }}
                          className="absolute inset-0 origin-left rounded-full bg-primary"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono-tabular mr-1 text-xs font-semibold text-muted-foreground">
                  {String(activeIndex + 1).padStart(2, "0")} /{" "}
                  {String(totalFrames).padStart(2, "0")}
                </span>

                <motion.div
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                >
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={prevLabel}
                    onClick={handlePrev}
                    className="size-9 rounded-full bg-background hover:border-primary hover:text-primary"
                  >
                    <ChevronLeft className="size-4" />
                  </Button>
                </motion.div>

                <motion.div
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                >
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={nextLabel}
                    onClick={handleNext}
                    className="size-9 rounded-full bg-background hover:border-primary hover:text-primary"
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                </motion.div>
              </div>
            </div>
          </div>
        </Reveal>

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
