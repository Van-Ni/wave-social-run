"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useInView,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import {
  ArrowUpRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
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

const AUTOPLAY_DURATION_MS = 5500;
const SWIPE_DISTANCE_THRESHOLD = 48;
const SWIPE_VELOCITY_THRESHOLD = 280;

interface PosterThemeStyle {
  canvas: string;
  glowPrimary: string;
  glowSecondary: string;
  thumb: string;
  stroke: string;
}

const POSTER_THEMES: Record<SocialRunGalleryFrame["theme"], PosterThemeStyle> = {
  tide: {
    canvas:
      "bg-[linear-gradient(135deg,#0036FF_0%,#0024B8_52%,#061133_100%)]",
    glowPrimary: "bg-[#60A5FA]/35",
    glowSecondary: "bg-[#0036FF]/45",
    thumb: "bg-[linear-gradient(135deg,#0036FF_0%,#001E8C_100%)]",
    stroke: "rgba(255,255,255,0.22)",
  },
  ink: {
    canvas:
      "bg-[linear-gradient(135deg,#0B1120_0%,#111B36_55%,#060A14_100%)]",
    glowPrimary: "bg-[#0036FF]/45",
    glowSecondary: "bg-[#38BDF8]/20",
    thumb: "bg-[linear-gradient(135deg,#172554_0%,#0A0D14_100%)]",
    stroke: "rgba(96,165,250,0.26)",
  },
  cobalt: {
    canvas:
      "bg-[linear-gradient(135deg,#001F9E_0%,#0A2BD6_48%,#071336_100%)]",
    glowPrimary: "bg-[#38BDF8]/30",
    glowSecondary: "bg-[#818CF8]/30",
    thumb: "bg-[linear-gradient(135deg,#0A2BD6_0%,#071336_100%)]",
    stroke: "rgba(255,255,255,0.2)",
  },
  slate: {
    canvas:
      "bg-[linear-gradient(135deg,#121A2F_0%,#1B2848_50%,#090E1C_100%)]",
    glowPrimary: "bg-[#0036FF]/40",
    glowSecondary: "bg-[#60A5FA]/20",
    thumb: "bg-[linear-gradient(135deg,#1E293B_0%,#0F172A_100%)]",
    stroke: "rgba(147,197,253,0.24)",
  },
};

const stageSlideVariants = {
  enter: ({
    dir,
    reduced,
  }: {
    dir: number;
    reduced: boolean;
  }) =>
    reduced
      ? { opacity: 0, x: 0, scale: 1 }
      : {
          opacity: 0,
          x: dir > 0 ? "6%" : "-6%",
          scale: 1.045,
        },
  center: ({ reduced }: { dir: number; reduced: boolean }) => ({
    opacity: 1,
    x: "0%",
    scale: 1,
    transition: reduced
      ? { duration: 0.15 }
      : {
          opacity: { duration: 0.45, ease: WAVE_EASE },
          x: { duration: 0.62, ease: WAVE_EASE },
          scale: { duration: 0.72, ease: WAVE_EASE },
        },
  }),
  exit: ({
    dir,
    reduced,
  }: {
    dir: number;
    reduced: boolean;
  }) =>
    reduced
      ? { opacity: 0, x: 0, scale: 1, transition: { duration: 0.12 } }
      : {
          opacity: 0,
          x: dir > 0 ? "-5%" : "5%",
          scale: 0.985,
          transition: {
            opacity: { duration: 0.36, ease: WAVE_EASE },
            x: { duration: 0.48, ease: WAVE_EASE },
            scale: { duration: 0.48, ease: WAVE_EASE },
          },
        },
};

function EditorialPosterCanvas({
  frame,
  slideNumber,
  reducedMotion,
}: {
  frame: SocialRunGalleryFrame;
  slideNumber: string;
  reducedMotion: boolean;
}) {
  const palette = POSTER_THEMES[frame.theme];

  return (
    <div className={cn("relative h-full w-full overflow-hidden", palette.canvas)}>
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

      {/* Atmospheric layered glows */}
      <motion.div
        aria-hidden="true"
        animate={
          reducedMotion
            ? undefined
            : { x: ["-3%", "4%", "-3%"], y: ["-2%", "3%", "-2%"] }
        }
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className={cn(
          "pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full blur-3xl will-change-transform",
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
        <circle
          cx="440"
          cy="270"
          r="5"
          fill="#FFFFFF"
          fillOpacity="0.65"
        />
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
        className="font-display pointer-events-none absolute right-5 top-12 select-none text-[7.5rem] font-bold leading-none tracking-tighter text-white/[0.08] sm:right-8 sm:top-10 sm:text-[10.5rem]"
      >
        {slideNumber}
      </span>

      {/* Readability bottom scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050A1B]/82 via-[#050A1B]/22 to-transparent"
      />
    </div>
  );
}

export function SocialRunsShowcase() {
  const { locale, copy } = useLandingLocale();
  const s = copy.showcase;
  const prefersReducedMotion = Boolean(useReducedMotion());

  const totalFrames = SOCIAL_RUN_GALLERY_FRAMES.length;
  const [[activeIndex, direction], setSlideState] = useState<[number, number]>([
    0, 1,
  ]);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(carouselRef, { amount: 0.15 });
  const remainingMsRef = useRef(AUTOPLAY_DURATION_MS);
  const startedAtRef = useRef<number | null>(null);
  const lastActiveIndexRef = useRef(activeIndex);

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

  const goToSlide = useCallback(
    (targetIndex: number, explicitDirection?: number) => {
      setSlideState(([currentIndex]) => {
        const normalized =
          ((targetIndex % totalFrames) + totalFrames) % totalFrames;
        if (normalized === currentIndex) {
          return [currentIndex, explicitDirection ?? 1];
        }
        const computedDirection =
          explicitDirection ?? (normalized > currentIndex ? 1 : -1);
        return [normalized, computedDirection];
      });
    },
    [totalFrames],
  );

  const handleNext = useCallback(() => {
    setSlideState(([currentIndex]) => [(currentIndex + 1) % totalFrames, 1]);
  }, [totalFrames]);

  const handlePrev = useCallback(() => {
    setSlideState(([currentIndex]) => [
      (currentIndex - 1 + totalFrames) % totalFrames,
      -1,
    ]);
  }, [totalFrames]);

  const handleDragEnd = useCallback(
    (
      _event: MouseEvent | TouchEvent | PointerEvent,
      info: PanInfo,
    ) => {
      setIsDragging(false);
      if (
        info.offset.x < -SWIPE_DISTANCE_THRESHOLD ||
        info.velocity.x < -SWIPE_VELOCITY_THRESHOLD
      ) {
        handleNext();
      } else if (
        info.offset.x > SWIPE_DISTANCE_THRESHOLD ||
        info.velocity.x > SWIPE_VELOCITY_THRESHOLD
      ) {
        handlePrev();
      }
    },
    [handleNext, handlePrev],
  );

  const activeFrame =
    SOCIAL_RUN_GALLERY_FRAMES[activeIndex] ?? SOCIAL_RUN_GALLERY_FRAMES[0]!;
  const activeCaption =
    locale === "en" ? activeFrame.captionEn : activeFrame.captionVi;
  const activeSummary =
    locale === "en" ? activeFrame.summaryEn : activeFrame.summaryVi;
  const activeNumber = String(activeIndex + 1).padStart(2, "0");

  const isAutoplayActive =
    totalFrames > 1 &&
    !isManuallyPaused &&
    !isHovering &&
    !isKeyboardFocused &&
    !isDragging &&
    !isTabHidden &&
    isInView;

  useEffect(() => {
    if (lastActiveIndexRef.current !== activeIndex) {
      lastActiveIndexRef.current = activeIndex;
      remainingMsRef.current = AUTOPLAY_DURATION_MS;
      startedAtRef.current = null;
    }

    if (!isAutoplayActive) {
      return;
    }

    const duration = Math.max(remainingMsRef.current, 0);
    startedAtRef.current = performance.now();

    const timerId = window.setTimeout(() => {
      remainingMsRef.current = AUTOPLAY_DURATION_MS;
      startedAtRef.current = null;
      handleNext();
    }, duration);

    return () => {
      window.clearTimeout(timerId);
      if (startedAtRef.current !== null) {
        const elapsed = performance.now() - startedAtRef.current;
        remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
        startedAtRef.current = null;
      }
    };
  }, [activeIndex, isAutoplayActive, handleNext]);

  const photoSlotLabel =
    locale === "en" ? "Photo updating" : "Đang cập nhật ảnh";
  const prevLabel = locale === "en" ? "Previous highlight" : "Kỳ chạy trước";
  const nextLabel = locale === "en" ? "Next highlight" : "Kỳ chạy tiếp theo";
  const pauseLabel = isManuallyPaused
    ? locale === "en"
      ? "Resume slideshow"
      : "Tiếp tục tự động chuyển"
    : locale === "en"
      ? "Pause slideshow"
      : "Tạm dừng tự động chuyển";
  const statusText = isManuallyPaused
    ? locale === "en"
      ? "Paused"
      : "Đang tạm dừng"
    : isHovering || isKeyboardFocused || isDragging
      ? locale === "en"
        ? "Paused"
        : "Tạm dừng"
      : locale === "en"
        ? "Autoplay"
        : "Tự động chuyển";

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

        {/* Editorial Spotlight Stage + Interactive Chapter Rail */}
        <Reveal delay={0.08} className="mt-8">
          <LayoutGroup id="wave-social-runs-showcase">
            <div
              ref={carouselRef}
              role="region"
              aria-roledescription="carousel"
              aria-label="WAVE Social Run photo highlights"
              tabIndex={0}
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
                }
              }}
              className="grid gap-4 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:grid-cols-12 lg:items-stretch lg:gap-5"
            >
              {/* Main Cinematic Stage (Left 8 cols on desktop, full width on mobile) */}
              <div className="relative min-h-[296px] overflow-hidden rounded-2xl border border-border/80 bg-[var(--wave-ink)] shadow-lg shadow-[#0A0D14]/10 sm:aspect-[16/10] sm:min-h-0 lg:col-span-8 lg:aspect-auto lg:min-h-[456px]">
                {/* Top segmented story progress indicators */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 top-3.5 z-20 flex gap-1.5 sm:inset-x-6 sm:top-4"
                >
                  {SOCIAL_RUN_GALLERY_FRAMES.map((frame, index) => {
                    const isCompleted = index < activeIndex;
                    const isCurrent = index === activeIndex;
                    return (
                      <div
                        key={frame.id}
                        className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/25 backdrop-blur-xs"
                      >
                        {isCompleted ? (
                          <span className="absolute inset-0 rounded-full bg-white/85" />
                        ) : null}
                        {isCurrent ? (
                          <span
                            key={`stage-bar-${activeIndex}`}
                            style={{
                              animationDuration: `${AUTOPLAY_DURATION_MS}ms`,
                              animationPlayState: isAutoplayActive
                                ? "running"
                                : "paused",
                            }}
                            className="animate-wave-slide-progress absolute inset-0 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.65)]"
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* Animated Slide Layer with clean swipe-to-advance */}
                <AnimatePresence
                  initial={false}
                  custom={{ dir: direction, reduced: prefersReducedMotion }}
                >
                  <motion.figure
                    key={activeFrame.id}
                    custom={{ dir: direction, reduced: prefersReducedMotion }}
                    variants={stageSlideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    drag={prefersReducedMotion ? false : "x"}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.18}
                    dragDirectionLock
                    dragTransition={{
                      bounceStiffness: 420,
                      bounceDamping: 34,
                    }}
                    onDragStart={() => setIsDragging(true)}
                    onDragEnd={handleDragEnd}
                    className="absolute inset-0 m-0 cursor-grab touch-pan-y select-none active:cursor-grabbing will-change-transform"
                  >
                    {activeFrame.imageSrc ? (
                      <>
                        <motion.div
                          initial={
                            prefersReducedMotion ? false : { scale: 1 }
                          }
                          animate={
                            prefersReducedMotion
                              ? { scale: 1 }
                              : { scale: 1.055 }
                          }
                          transition={{
                            duration: 8.5,
                            ease: "easeOut",
                          }}
                          className="relative h-full w-full will-change-transform"
                        >
                          <Image
                            src={activeFrame.imageSrc}
                            alt={activeFrame.imageAlt}
                            fill
                            priority={activeIndex === 0}
                            draggable={false}
                            sizes="(max-width: 1024px) 100vw, 760px"
                            className="object-cover object-center"
                          />
                        </motion.div>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050C24]/92 via-[#061133]/35 to-[#050C24]/40"
                        />
                      </>
                    ) : (
                      <EditorialPosterCanvas
                        frame={activeFrame}
                        slideNumber={activeNumber}
                        reducedMotion={prefersReducedMotion}
                      />
                    )}

                    {/* Top Meta Strip */}
                    <div className="pointer-events-none absolute inset-x-4 top-8 z-10 flex items-center justify-between gap-3 sm:inset-x-6 sm:top-9">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular rounded-md border border-white/30 bg-[var(--wave-tide)]/92 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white shadow-xs backdrop-blur-xs">
                          {activeFrame.edition}
                        </span>
                        {!activeFrame.imageSrc ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2 py-1 text-[10px] font-medium text-white/85 backdrop-blur-xs">
                            <Camera className="size-3" aria-hidden="true" />
                            {photoSlotLabel}
                          </span>
                        ) : null}
                      </div>

                      <WaveLogo variant="white" size="sm" />
                    </div>

                    {/* Bottom Editorial Caption with gentle stagger */}
                    <motion.figcaption
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 14 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -8, transition: { duration: 0.2 } }
                      }
                      transition={{
                        duration: 0.48,
                        delay: prefersReducedMotion ? 0 : 0.08,
                        ease: WAVE_EASE,
                      }}
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 p-5 text-white sm:p-7"
                    >
                      <h3 className="font-display text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl lg:text-[1.7rem]">
                        {activeCaption}
                      </h3>

                      {activeSummary ? (
                        <p className="line-clamp-2 max-w-xl text-xs leading-relaxed text-white/82 sm:text-sm">
                          {activeSummary}
                        </p>
                      ) : null}

                      <div className="mt-0.5 flex items-center justify-between gap-3 pt-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90">
                          <MapPin
                            className="size-3.5 shrink-0 text-[#60A5FA]"
                            aria-hidden="true"
                          />
                          <span>{activeFrame.location}</span>
                        </span>

                        <span className="font-mono-tabular hidden text-xs font-semibold tracking-wider text-white/70 sm:inline">
                          {activeNumber} / {String(totalFrames).padStart(2, "0")}
                        </span>
                      </div>
                    </motion.figcaption>
                  </motion.figure>
                </AnimatePresence>
              </div>

              {/* Desktop Interactive Chapter Playlist (Right 4 cols) */}
              <div className="hidden flex-col justify-between rounded-2xl border border-border bg-background shadow-xs lg:col-span-4 lg:flex">
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs font-bold tracking-wider text-foreground">
                      {activeNumber} / {String(totalFrames).padStart(2, "0")}
                    </span>
                    <span className="text-border">·</span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                      <span
                        className={cn(
                          "size-1.5 rounded-full transition-colors",
                          isAutoplayActive
                            ? "bg-primary"
                            : "bg-muted-foreground/40",
                        )}
                      />
                      {statusText}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={pauseLabel}
                      onClick={() => setIsManuallyPaused((prev) => !prev)}
                      className="size-8 rounded-full text-muted-foreground hover:text-foreground"
                    >
                      {isManuallyPaused ? (
                        <Play className="size-3.5" />
                      ) : (
                        <Pause className="size-3.5" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={prevLabel}
                      onClick={handlePrev}
                      className="size-8 rounded-full bg-background hover:border-primary hover:text-primary"
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={nextLabel}
                      onClick={handleNext}
                      className="size-8 rounded-full bg-background hover:border-primary hover:text-primary"
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label="Danh sách các kỳ WAVE Social Run"
                  className="flex flex-1 flex-col justify-center gap-1 p-2"
                >
                  {SOCIAL_RUN_GALLERY_FRAMES.map((frame, index) => {
                    const isCurrent = index === activeIndex;
                    const itemCaption =
                      locale === "en" ? frame.captionEn : frame.captionVi;
                    const itemNumber = String(index + 1).padStart(2, "0");
                    const palette = POSTER_THEMES[frame.theme];

                    return (
                      <button
                        key={frame.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        onClick={() => goToSlide(index)}
                        className={cn(
                          "group relative flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isCurrent
                            ? "text-foreground"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                        )}
                      >
                        {isCurrent ? (
                          <motion.span
                            layoutId="wave-active-chapter-bg"
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : {
                                    type: "spring",
                                    stiffness: 380,
                                    damping: 34,
                                  }
                            }
                            className="pointer-events-none absolute inset-0 rounded-xl bg-primary/[0.07] ring-1 ring-primary/20"
                          />
                        ) : null}

                        {isCurrent ? (
                          <motion.span
                            layoutId="wave-active-chapter-bar"
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : {
                                    type: "spring",
                                    stiffness: 380,
                                    damping: 34,
                                  }
                            }
                            className="pointer-events-none absolute inset-y-2 left-0 w-[3px] rounded-full bg-primary"
                          />
                        ) : null}

                        {/* Mini thumbnail preview */}
                        <span
                          className={cn(
                            "relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border transition-transform duration-300",
                            isCurrent
                              ? "border-primary/40 shadow-xs"
                              : "border-border/80 group-hover:scale-[1.03]",
                            !frame.imageSrc ? palette.thumb : "bg-[var(--wave-ink)]",
                          )}
                        >
                          {frame.imageSrc ? (
                            <Image
                              src={frame.imageSrc}
                              alt=""
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          ) : (
                            <span className="font-mono-tabular flex h-full w-full items-center justify-center text-xs font-bold text-white/85">
                              {itemNumber}
                            </span>
                          )}
                        </span>

                        <span className="relative min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "font-mono-tabular text-[10px] font-bold uppercase tracking-[0.14em]",
                                isCurrent
                                  ? "text-primary"
                                  : "text-muted-foreground/80",
                              )}
                            >
                              {frame.edition}
                            </span>
                          </span>
                          <span className="mt-0.5 block truncate text-xs font-bold leading-snug text-foreground">
                            {itemCaption}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {frame.location}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile / Tablet Controls & Compact Selector (< lg) */}
              <div className="flex flex-col gap-3 lg:hidden">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    {SOCIAL_RUN_GALLERY_FRAMES.map((frame, index) => {
                      const isCurrent = index === activeIndex;
                      return (
                        <button
                          key={frame.id}
                          type="button"
                          aria-label={`Slide ${index + 1} / ${totalFrames}`}
                          aria-current={isCurrent ? "true" : undefined}
                          onClick={() => goToSlide(index)}
                          className={cn(
                            "h-2 rounded-full transition-all duration-300",
                            isCurrent
                              ? "w-7 bg-primary"
                              : "w-2 bg-border hover:bg-muted-foreground/50",
                          )}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tabular mr-1 text-xs font-semibold text-muted-foreground">
                      {activeNumber} / {String(totalFrames).padStart(2, "0")}
                    </span>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={pauseLabel}
                      onClick={() => setIsManuallyPaused((prev) => !prev)}
                      className="size-8 rounded-full text-muted-foreground hover:text-foreground"
                    >
                      {isManuallyPaused ? (
                        <Play className="size-3.5" />
                      ) : (
                        <Pause className="size-3.5" />
                      )}
                    </Button>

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
                  </div>
                </div>
              </div>
            </div>
          </LayoutGroup>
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
