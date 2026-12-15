"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { A11y, Autoplay, EffectCoverflow } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper/types";
import "swiper/css";
import "swiper/css/effect-coverflow";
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
} from "@/lib/social-runs-gallery";
import { cn } from "@/lib/utils";
import { WAVE_BRAND } from "@/lib/wave-brand";

const AUTOPLAY_DURATION_MS = 5000;
const TRANSITION_SPEED_MS = 620;
const REDUCED_SPEED_MS = 150;

interface DeckEntry {
  frame: SocialRunGalleryFrame;
  frameIndex: number;
  deckKey: string;
}

// Duplicate the 6 frames into a 12-slide ring so wide 3D Coverflow loops seamlessly
// with flanking cards always populated on both sides without edge pop-in.
const LOOP_DECK: DeckEntry[] = [
  ...SOCIAL_RUN_GALLERY_FRAMES.map((frame, frameIndex) => ({
    frame,
    frameIndex,
    deckKey: `a-${frame.id}`,
  })),
  ...SOCIAL_RUN_GALLERY_FRAMES.map((frame, frameIndex) => ({
    frame,
    frameIndex,
    deckKey: `b-${frame.id}`,
  })),
];

interface PosterThemeStyle {
  canvas: string;
  glowPrimary: string;
  glowSecondary: string;
  stroke: string;
}

const POSTER_THEMES: Record<SocialRunGalleryFrame["theme"], PosterThemeStyle> = {
  tide: {
    canvas:
      "bg-[linear-gradient(135deg,#0036FF_0%,#0024B8_52%,#061133_100%)]",
    glowPrimary: "bg-[#60A5FA]/35",
    glowSecondary: "bg-[#0036FF]/45",
    stroke: "rgba(255,255,255,0.22)",
  },
  ink: {
    canvas:
      "bg-[linear-gradient(135deg,#0B1120_0%,#111B36_55%,#060A14_100%)]",
    glowPrimary: "bg-[#0036FF]/45",
    glowSecondary: "bg-[#38BDF8]/22",
    stroke: "rgba(96,165,250,0.26)",
  },
  cobalt: {
    canvas:
      "bg-[linear-gradient(135deg,#001F9E_0%,#0A2BD6_48%,#071336_100%)]",
    glowPrimary: "bg-[#38BDF8]/30",
    glowSecondary: "bg-[#818CF8]/30",
    stroke: "rgba(255,255,255,0.2)",
  },
  slate: {
    canvas:
      "bg-[linear-gradient(135deg,#121A2F_0%,#1B2848_50%,#090E1C_100%)]",
    glowPrimary: "bg-[#0036FF]/40",
    glowSecondary: "bg-[#60A5FA]/20",
    stroke: "rgba(147,197,253,0.24)",
  },
};

const detailContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: (reduced: boolean) => ({
    opacity: 1,
    transition: reduced
      ? { duration: 0.12 }
      : {
          staggerChildren: 0.06,
          delayChildren: 0.04,
        },
  }),
  exit: (reduced: boolean) => ({
    opacity: 0,
    y: reduced ? 0 : -4,
    transition: { duration: reduced ? 0.08 : 0.14, ease: WAVE_EASE },
  }),
};

const detailItemVariants: Variants = {
  hidden: (reduced: boolean) => ({
    opacity: 0,
    y: reduced ? 0 : 10,
  }),
  visible: (reduced: boolean) => ({
    opacity: 1,
    y: 0,
    transition: reduced
      ? { duration: 0.12 }
      : { duration: 0.36, ease: WAVE_EASE },
  }),
};

function EditorialPosterCanvas({
  frame,
  slideNumber,
  caption,
}: {
  frame: SocialRunGalleryFrame;
  slideNumber: string;
  caption: string;
}) {
  const palette = POSTER_THEMES[frame.theme];

  return (
    <div
      className={cn(
        "wave-stage-zoom-media relative flex h-full w-full flex-col justify-end overflow-hidden p-6 will-change-transform",
        palette.canvas,
      )}
    >
      {/* Subtle athletic micro-dot grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />

      {/* Atmospheric layered cobalt glows */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full blur-3xl",
          palette.glowPrimary,
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -bottom-24 -left-16 h-64 w-80 rounded-full blur-3xl",
          palette.glowSecondary,
        )}
      />

      {/* Flowing WAVE topographic route lines */}
      <svg
        aria-hidden="true"
        viewBox="0 0 800 500"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M-40 310 C 120 220, 260 390, 440 270 C 600 165, 700 265, 860 185"
          stroke={palette.stroke}
          strokeWidth="2"
        />
        <path
          d="M-40 355 C 150 265, 310 435, 485 310 C 645 198, 730 295, 860 228"
          stroke={palette.stroke}
          strokeWidth="1.25"
          strokeDasharray="6 8"
        />
        <path
          d="M-40 255 C 140 175, 250 325, 420 220 C 570 128, 690 215, 860 135"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />
        <circle cx="440" cy="270" r="5" fill="#FFFFFF" fillOpacity="0.65" />
        <circle
          cx="440"
          cy="270"
          r="14"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="1.2"
        />
      </svg>

      {/* Architectural edition index watermark */}
      <span
        aria-hidden="true"
        className="font-display pointer-events-none absolute right-6 top-10 select-none text-[6.5rem] font-bold leading-none tracking-tighter text-white/[0.1] sm:text-[9.5rem]"
      >
        {slideNumber}
      </span>

      <div className="relative z-10 max-w-md space-y-1.5 text-white">
        <span className="font-mono-tabular inline-block rounded-md border border-white/25 bg-white/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/95">
          {frame.edition}
        </span>
        <p className="font-display text-xl font-bold leading-tight tracking-tight sm:text-2xl">
          {caption}
        </p>
      </div>
    </div>
  );
}

export function SocialRunsShowcase() {
  const { locale, copy } = useLandingLocale();
  const s = copy.showcase;
  const prefersReducedMotion = Boolean(useReducedMotion());

  const totalFrames = SOCIAL_RUN_GALLERY_FRAMES.length;
  const totalDeckSlides = LOOP_DECK.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);
  const swiperRef = useRef<SwiperInstance | null>(null);
  const stageProgressBarRef = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(carouselRef, { amount: 0.15 });

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    handleVisibilityChange();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const isAutoplayActive =
    totalFrames > 1 &&
    !isHovering &&
    !isKeyboardFocused &&
    !isTabHidden &&
    isInView;

  const isAutoplayActiveRef = useRef(isAutoplayActive);
  isAutoplayActiveRef.current = isAutoplayActive;

  const setProgressBars = useCallback((ratio: number) => {
    const clamped = Math.min(1, Math.max(0, ratio));
    if (stageProgressBarRef.current) {
      stageProgressBarRef.current.style.transform = `scaleX(${clamped})`;
    }
  }, []);

  // Keep Swiper's Autoplay controller strictly synchronized with hover/focus/in-view state.
  // Using stop()/start() avoids Swiper's internal pause() auto-resuming on slide transitions.
  const syncSwiperAutoplay = useCallback((shouldRun: boolean) => {
    const swiper = swiperRef.current;
    if (!swiper || swiper.destroyed || !swiper.autoplay) return;

    if (shouldRun) {
      if (!swiper.autoplay.running) {
        swiper.autoplay.start();
      } else if (swiper.autoplay.paused) {
        swiper.autoplay.resume();
      }
    } else if (swiper.autoplay.running) {
      swiper.autoplay.stop();
    }
  }, []);

  useEffect(() => {
    syncSwiperAutoplay(isAutoplayActive);
  }, [isAutoplayActive, syncSwiperAutoplay]);

  const restartAutoplayDelay = useCallback(() => {
    setProgressBars(0);
    const swiper = swiperRef.current;
    if (!swiper || swiper.destroyed || !swiper.autoplay) return;
    if (isAutoplayActiveRef.current) {
      swiper.autoplay.stop();
      swiper.autoplay.start();
    }
  }, [setProgressBars]);

  const handleSwiperInit = useCallback(
    (swiper: SwiperInstance) => {
      swiperRef.current = swiper;
      syncSwiperAutoplay(isAutoplayActiveRef.current);
    },
    [syncSwiperAutoplay],
  );

  const handleSlideChange = useCallback(
    (swiper: SwiperInstance) => {
      const normalized =
        ((swiper.realIndex % totalFrames) + totalFrames) % totalFrames;
      setActiveIndex(normalized);
      setProgressBars(0);
    },
    [setProgressBars, totalFrames],
  );

  const handleAutoplayTimeLeft = useCallback(
    (_swiper: SwiperInstance, _timeLeft: number, percentage: number) => {
      setProgressBars(1 - percentage);
    },
    [setProgressBars],
  );

  // Pick the nearest copy of targetFrameIndex in the 12-slide ring so 3D rotation takes the shortest path
  const goToSlide = useCallback(
    (targetFrameIndex: number) => {
      const swiper = swiperRef.current;
      if (!swiper || swiper.destroyed) return;

      const currentReal = swiper.realIndex;
      const candA = targetFrameIndex;
      const candB = targetFrameIndex + totalFrames;
      const dist = (from: number, to: number) => {
        const diff = Math.abs(from - to);
        return Math.min(diff, totalDeckSlides - diff);
      };
      const bestTarget =
        dist(currentReal, candA) <= dist(currentReal, candB) ? candA : candB;

      swiper.slideToLoop(bestTarget);
      restartAutoplayDelay();
    },
    [restartAutoplayDelay, totalDeckSlides, totalFrames],
  );

  const handleNext = useCallback(() => {
    const swiper = swiperRef.current;
    if (!swiper || swiper.destroyed) return;
    swiper.slideNext();
    restartAutoplayDelay();
  }, [restartAutoplayDelay]);

  const handlePrev = useCallback(() => {
    const swiper = swiperRef.current;
    if (!swiper || swiper.destroyed) return;
    swiper.slidePrev();
    restartAutoplayDelay();
  }, [restartAutoplayDelay]);

  const activeFrame =
    SOCIAL_RUN_GALLERY_FRAMES[activeIndex] ?? SOCIAL_RUN_GALLERY_FRAMES[0]!;
  const activeCaption =
    locale === "en" ? activeFrame.captionEn : activeFrame.captionVi;
  const activeLead =
    locale === "en" ? activeFrame.leadEn : activeFrame.leadVi;
  const activeSummary =
    locale === "en" ? activeFrame.summaryEn : activeFrame.summaryVi;
  const activeLocation =
    locale === "en" ? activeFrame.locationEn : activeFrame.locationVi;
  const activeScheduleTitle =
    locale === "en" ? activeFrame.scheduleTitleEn : activeFrame.scheduleTitleVi;
  const activeAlbumLabel =
    locale === "en"
      ? (activeFrame.albumLabelEn ?? "View Event Photos")
      : (activeFrame.albumLabelVi ?? "Xem ảnh sự kiện");
  const activeNumber = String(activeIndex + 1).padStart(2, "0");
  const totalFormatted = String(totalFrames).padStart(2, "0");

  const photoSlotLabel =
    locale === "en" ? "Photo updating" : "Đang cập nhật ảnh";
  const prevLabel = locale === "en" ? "Previous Social Run" : "Kỳ chạy trước";
  const nextLabel =
    locale === "en" ? "Next Social Run" : "Kỳ chạy tiếp theo";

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
      </div>

      {/* Photo-First 3D Coverflow Carousel Region */}
      <Reveal delay={0.08} className="mt-6 sm:mt-8">
        <div
          ref={carouselRef}
            role="region"
            aria-roledescription="carousel"
            aria-label={
              locale === "en"
                ? "WAVE Social Run 3D highlights carousel"
                : "Trình chiếu 3D các kỳ WAVE Social Run"
            }
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                setIsHovering(true);
              }
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") {
                setIsHovering(false);
              }
            }}
            onFocus={(event) => {
              const isVisibleFocus =
                event.target instanceof HTMLElement &&
                event.target.matches(":focus-visible");
              setIsKeyboardFocused(isVisibleFocus);
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setIsKeyboardFocused(false);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") {
                event.preventDefault();
                handleNext();
              } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                handlePrev();
              } else if (event.key === "Home") {
                event.preventDefault();
                goToSlide(0);
              } else if (event.key === "End") {
                event.preventDefault();
                goToSlide(totalFrames - 1);
              }
            }}
            className="min-w-0"
          >
            {/* Screen-reader live announcement for current slide */}
            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {`${activeNumber} / ${totalFormatted}: ${activeCaption}`}
            </p>

            {/* Pure Unobstructed 3D Coverflow Photo Stage */}
            <div
              id="wave-social-run-stage"
              role="tabpanel"
              aria-label={activeCaption}
              className="relative mx-auto max-w-7xl overflow-hidden"
            >
              {/* Floating Side Navigation Arrows */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={prevLabel}
                onClick={handlePrev}
                className="absolute left-2 top-1/2 z-30 inline-flex size-9 -translate-y-1/2 rounded-full border-border/90 bg-background/95 shadow-lg backdrop-blur-xs transition-all hover:scale-105 hover:border-primary hover:bg-background hover:text-primary md:left-3 md:size-11 lg:left-6"
              >
                <ChevronLeft className="size-4 md:size-5" />
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={nextLabel}
                onClick={handleNext}
                className="absolute right-2 top-1/2 z-30 inline-flex size-9 -translate-y-1/2 rounded-full border-border/90 bg-background/95 shadow-lg backdrop-blur-xs transition-all hover:scale-105 hover:border-primary hover:bg-background hover:text-primary md:right-3 md:size-11 lg:right-6"
              >
                <ChevronRight className="size-4 md:size-5" />
              </Button>

              <Swiper
                modules={[Autoplay, EffectCoverflow, A11y]}
                effect="coverflow"
                centeredSlides
                slidesPerView="auto"
                slideToClickedSlide
                loop
                grabCursor
                speed={
                  prefersReducedMotion ? REDUCED_SPEED_MS : TRANSITION_SPEED_MS
                }
                coverflowEffect={
                  prefersReducedMotion
                    ? {
                        rotate: 0,
                        stretch: 0,
                        depth: 0,
                        scale: 0.94,
                        modifier: 1,
                        slideShadows: false,
                      }
                    : {
                        rotate: 20,
                        stretch: 44,
                        depth: 165,
                        scale: 0.86,
                        modifier: 1,
                        slideShadows: true,
                      }
                }
                autoplay={
                  totalFrames > 1
                    ? {
                        delay: AUTOPLAY_DURATION_MS,
                        disableOnInteraction: false,
                        pauseOnMouseEnter: false,
                      }
                    : false
                }
                a11y={{
                  prevSlideMessage: prevLabel,
                  nextSlideMessage: nextLabel,
                }}
                onSwiper={handleSwiperInit}
                onRealIndexChange={handleSlideChange}
                onAutoplayTimeLeft={handleAutoplayTimeLeft}
                className="wave-showcase-swiper wave-coverflow-swiper"
              >
                {LOOP_DECK.map(({ frame, frameIndex, deckKey }) => {
                  const slideNum = String(frameIndex + 1).padStart(2, "0");
                  const caption =
                    locale === "en" ? frame.captionEn : frame.captionVi;
                  const altText =
                    locale === "en" ? frame.imageAltEn : frame.imageAltVi;

                  return (
                    <SwiperSlide key={deckKey}>
                      {({ isActive }) => (
                        <figure
                          className={cn(
                            "relative m-0 aspect-[3/2] w-full overflow-hidden rounded-2xl border bg-[var(--wave-ink)] transition-shadow duration-500",
                            isActive
                              ? "border-primary/40 shadow-[0_22px_50px_-16px_rgba(0,54,255,0.28)]"
                              : "border-black/15 shadow-lg shadow-black/15",
                          )}
                        >
                          {/* Top Segmented Story Progress Bar on Active Card */}
                          {isActive ? (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-3.5 top-3 z-20 flex gap-1.5 sm:inset-x-5 sm:top-3.5"
                            >
                              {SOCIAL_RUN_GALLERY_FRAMES.map((item, idx) => {
                                const isCompleted = idx < activeIndex;
                                const isCurrentBar = idx === activeIndex;
                                return (
                                  <div
                                    key={item.id}
                                    className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-black/30 backdrop-blur-xs"
                                  >
                                    {isCompleted ? (
                                      <span className="absolute inset-0 rounded-full bg-white/90" />
                                    ) : null}
                                    {isCurrentBar ? (
                                      <span
                                        key={`stage-bar-${deckKey}-${activeIndex}`}
                                        ref={stageProgressBarRef}
                                        style={{ transform: "scaleX(0)" }}
                                        className="absolute inset-0 origin-left rounded-full bg-white shadow-[0_0_8px_rgba(0,54,255,0.65)] will-change-transform"
                                      />
                                    ) : null}
                                  </div>
                                );
                              })}
                            </div>
                          ) : null}

                          {/* Crystal-Clear Unobstructed Photo (ZERO dark fog over subjects) */}
                          {frame.imageSrc ? (
                            <div className="wave-stage-zoom-media relative h-full w-full will-change-transform">
                              <Image
                                src={frame.imageSrc}
                                alt={altText}
                                fill
                                quality={95}
                                priority={deckKey === "a-gallery-01"}
                                draggable={false}
                                sizes="(max-width: 640px) 92vw, 760px"
                                className="object-cover object-center"
                              />
                            </div>
                          ) : (
                            <EditorialPosterCanvas
                              frame={frame}
                              slideNumber={slideNum}
                              caption={caption}
                            />
                          )}

                          {/* Minimal Corner Badges (never obscuring subjects) */}
                          <div
                            className={cn(
                              "pointer-events-none absolute inset-x-3.5 z-20 flex items-center justify-between gap-2 sm:inset-x-5",
                              isActive ? "top-7" : "top-3.5",
                            )}
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono-tabular rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.14em] text-white backdrop-blur-xs">
                                {slideNum} / {totalFormatted}
                              </span>
                              {!frame.imageSrc ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-xs">
                                  <Camera
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                  {photoSlotLabel}
                                </span>
                              ) : null}
                            </div>

                            <span className="rounded-md bg-black/40 px-2 py-1 backdrop-blur-xs">
                              <WaveLogo variant="white" size="sm" />
                            </span>
                          </div>

                          {/* Subtle bottom corner badge on flanking cards only */}
                          {!isActive && frame.imageSrc ? (
                            <figcaption className="pointer-events-none absolute bottom-3 left-3.5 right-3.5 z-20 flex items-center">
                              <span className="font-mono-tabular truncate rounded-full bg-black/60 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur-xs">
                                {frame.edition}
                              </span>
                            </figcaption>
                          ) : null}
                        </figure>
                      )}
                    </SwiperSlide>
                  );
                })}
              </Swiper>
            </div>

            {/* Clean Editorial Info Card */}
            <div className="mx-auto mt-2 max-w-6xl px-4 sm:px-6">
              {/* Active Event Story Panel (crisp typography on clean white surface) */}
              <div className="relative overflow-hidden rounded-2xl border border-border bg-background p-5 shadow-xs sm:p-6">
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-1 bg-primary"
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeFrame.id}
                    custom={prefersReducedMotion}
                    variants={detailContainerVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="space-y-3 pl-2"
                  >
                    {/* Row 1: Edition Badge + Location + Action Link */}
                    <motion.div
                      custom={prefersReducedMotion}
                      variants={detailItemVariants}
                      className="flex flex-wrap items-center justify-between gap-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono-tabular inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
                          <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-white"
                          />
                          {activeFrame.edition}
                        </span>

                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <MapPin
                            className="size-3.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>{activeLocation}</span>
                        </span>
                      </div>

                      {activeFrame.albumUrl ? (
                        <Button asChild size="sm" className="rounded-full px-4">
                          <a
                            href={activeFrame.albumUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span>{activeAlbumLabel}</span>
                            <ArrowUpRight className="size-4" />
                          </a>
                        </Button>
                      ) : null}
                    </motion.div>

                    {/* Row 2: Event Title */}
                    <motion.h3
                      custom={prefersReducedMotion}
                      variants={detailItemVariants}
                      className="font-display text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl"
                    >
                      {activeCaption}
                    </motion.h3>

                    {/* Row 3: Lead + Full Description */}
                    {activeLead ? (
                      <motion.p
                        custom={prefersReducedMotion}
                        variants={detailItemVariants}
                        className="text-sm font-semibold text-primary"
                      >
                        {activeLead}
                      </motion.p>
                    ) : null}

                    {activeSummary ? (
                      <motion.p
                        custom={prefersReducedMotion}
                        variants={detailItemVariants}
                        className="max-w-4xl text-sm leading-relaxed text-muted-foreground"
                      >
                        {activeSummary}
                      </motion.p>
                    ) : null}

                    {/* Row 4: Optional Weekly Schedule (Page 5) */}
                    {activeFrame.scheduleItems &&
                    activeFrame.scheduleItems.length > 0 ? (
                      <motion.div
                        custom={prefersReducedMotion}
                        variants={detailItemVariants}
                        className="space-y-2 pt-1"
                      >
                        {activeScheduleTitle ? (
                          <p className="font-mono-tabular inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                            <Calendar
                              className="size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{activeScheduleTitle}</span>
                          </p>
                        ) : null}
                        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {activeFrame.scheduleItems.map((item) => (
                            <li
                              key={`${item.dayEn}-${item.activity}`}
                              className="rounded-xl border border-primary/15 bg-[var(--wave-tide-soft)]/70 px-3 py-2"
                            >
                              <span className="font-mono-tabular block text-[10px] font-bold uppercase tracking-wider text-primary">
                                {locale === "en" ? item.dayEn : item.dayVi}
                              </span>
                              <span className="mt-0.5 block text-xs font-bold text-foreground">
                                {item.activity}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    ) : null}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
      </Reveal>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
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
