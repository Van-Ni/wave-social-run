"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowDown } from "lucide-react";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { WAVE_EASE } from "@/components/public/motion-primitives";
import { WaveLogo } from "@/components/shared/wave-logo";
import { Button } from "@/components/ui/button";
import { smoothScrollToSection } from "@/lib/smooth-scroll";
import { WAVE_BRAND } from "@/lib/wave-brand";

const SLOGAN_LINES = ["We Flow.", "We Connect.", "We WAVE."] as const;

export function HeroSection() {
  const { copy } = useLandingLocale();
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const bgScrollScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -28]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.55]);

  return (
    <section
      ref={sectionRef}
      className="relative isolate overflow-hidden border-b border-border bg-[var(--wave-ink)] text-white"
    >
      {/* Parallax + Ambient Ken Burns background photo */}
      <motion.div
        style={
          prefersReducedMotion ? undefined : { y: bgY, scale: bgScrollScale }
        }
        className="absolute inset-0 will-change-transform"
      >
        <motion.div
          initial={
            prefersReducedMotion ? false : { scale: 1.1, opacity: 0.82 }
          }
          animate={
            prefersReducedMotion
              ? { scale: 1, opacity: 1 }
              : {
                  scale: [1.04, 1.1, 1.04],
                  x: ["0%", "-1.2%", "0.8%", "0%"],
                  opacity: 1,
                }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.9, ease: WAVE_EASE },
                  scale: {
                    duration: 18,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  x: {
                    duration: 22,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                }
          }
          className="relative h-full w-full will-change-transform"
        >
          <Image
            src="/images/wave-hero-banner.jpg"
            alt={copy.hero.bannerAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </motion.div>
      </motion.div>

      {/* Primary readability scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#061133]/92 via-[#081642]/78 to-[#061133]/52"
      />

      {/* Ambient Tide energy glow */}
      {!prefersReducedMotion ? (
        <motion.div
          aria-hidden="true"
          animate={{
            opacity: [0.22, 0.4, 0.22],
            x: ["-6%", "6%", "-6%"],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="pointer-events-none absolute -left-24 top-1/4 h-[380px] w-[520px] rounded-full bg-[var(--wave-tide)]/35 blur-[110px]"
        />
      ) : null}

      {/* Flowing WAVE kinetic lines along bottom edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 overflow-hidden opacity-70"
      >
        <motion.svg
          viewBox="0 0 1440 80"
          fill="none"
          preserveAspectRatio="none"
          animate={
            prefersReducedMotion
              ? undefined
              : { x: ["0%", "-50%"] }
          }
          transition={{
            duration: 13,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute inset-0 h-full w-[200%] will-change-transform"
        >
          <path
            d="M0 48 C 120 20, 240 20, 360 48 C 480 76, 600 76, 720 48 C 840 20, 960 20, 1080 48 C 1200 76, 1320 76, 1440 48"
            stroke="rgba(0, 54, 255, 0.9)"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </motion.svg>
        <motion.svg
          viewBox="0 0 1440 80"
          fill="none"
          preserveAspectRatio="none"
          animate={
            prefersReducedMotion
              ? undefined
              : { x: ["-50%", "0%"] }
          }
          transition={{
            duration: 19,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute inset-0 h-full w-[200%] will-change-transform"
        >
          <path
            d="M0 56 C 120 76, 240 76, 360 56 C 480 34, 600 34, 720 56 C 840 76, 960 76, 1080 56 C 1200 34, 1320 34, 1440 56"
            stroke="rgba(255, 255, 255, 0.32)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </motion.svg>
      </div>

      {/* Hero foreground content with counter-parallax */}
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : { y: contentY, opacity: contentOpacity }
        }
        className="relative mx-auto flex min-h-[520px] max-w-6xl flex-col justify-end px-4 py-14 sm:min-h-[580px] sm:px-6 md:justify-center md:py-24"
      >
        <div className="max-w-2xl space-y-6">
          {/* WAVE Brand Pill with periodic sheen sweep */}
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.05, ease: WAVE_EASE }}
            className="relative inline-flex flex-wrap items-center gap-3 overflow-hidden rounded-md border border-white/25 bg-[var(--wave-tide)]/92 px-3.5 py-2 shadow-lg shadow-[#0036FF]/25"
          >
            {!prefersReducedMotion ? (
              <motion.span
                aria-hidden="true"
                initial={{ x: "-140%" }}
                animate={{ x: ["-140%", "240%"] }}
                transition={{
                  duration: 1.4,
                  delay: 1.1,
                  repeat: Infinity,
                  repeatDelay: 4.5,
                  ease: WAVE_EASE,
                }}
                className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              />
            ) : null}
            <WaveLogo variant="white" size="sm" priority />
            <span className="border-l border-white/35 pl-3 text-xs font-bold uppercase tracking-[0.18em] text-white">
              {WAVE_BRAND.fullName}
            </span>
          </motion.div>

          <div className="space-y-3">
            {/* Eyebrow with live kinetic pulse dot */}
            <motion.p
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.48, delay: 0.14, ease: WAVE_EASE }}
              className="font-mono-tabular inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.22em] text-white/90 sm:text-sm"
            >
              <span className="relative flex size-2" aria-hidden="true">
                {!prefersReducedMotion ? (
                  <motion.span
                    animate={{ scale: [1, 2.2, 1], opacity: [0.85, 0, 0.85] }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                    className="absolute inline-flex h-full w-full rounded-full bg-[var(--wave-tide)]"
                  />
                ) : null}
                <span className="relative inline-flex size-2 rounded-full bg-white" />
              </span>
              {copy.hero.eyebrow}
            </motion.p>

            {/* Kinetic masked 3-line display slogan */}
            <h1 className="font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
              {SLOGAN_LINES.map((line, index) => {
                const isLast = index === SLOGAN_LINES.length - 1;
                return (
                  <span key={line} className="block overflow-hidden pb-0.5">
                    <motion.span
                      className="relative inline-block"
                      initial={{ opacity: 0, y: "108%", skewY: 2.5 }}
                      animate={{ opacity: 1, y: "0%", skewY: 0 }}
                      transition={{
                        duration: 0.58,
                        delay: 0.22 + index * 0.1,
                        ease: WAVE_EASE,
                      }}
                    >
                      {line}
                      {isLast ? (
                        <motion.span
                          aria-hidden="true"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: 0.65,
                            delay: 0.62,
                            ease: WAVE_EASE,
                          }}
                          className="mt-1 block h-1 w-full origin-left rounded-full bg-[var(--wave-tide)]"
                        />
                      ) : null}
                    </motion.span>
                  </span>
                );
              })}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.5, ease: WAVE_EASE }}
              className="max-w-xl text-base leading-relaxed text-white/90 sm:text-lg"
            >
              {copy.hero.description}
            </motion.p>
          </div>

          {/* Interactive sporty CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.52, delay: 0.62, ease: WAVE_EASE }}
            className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center"
          >
            <motion.div
              whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.2, ease: WAVE_EASE }}
              className="w-full sm:w-auto"
            >
              <Button
                asChild
                variant="default"
                size="lg"
                className="group relative w-full overflow-hidden shadow-lg shadow-[#0036FF]/35 sm:w-auto"
              >
                <a
                  href="#register-now"
                  onClick={(event) => {
                    if (smoothScrollToSection("register-now")) {
                      event.preventDefault();
                    }
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-[320%]"
                  />
                  <span>{copy.hero.primaryCta}</span>
                  <motion.span
                    aria-hidden="true"
                    animate={
                      prefersReducedMotion ? undefined : { y: [0, 3.5, 0] }
                    }
                    transition={{
                      duration: 1.6,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="inline-flex"
                  >
                    <ArrowDown className="size-4" />
                  </motion.span>
                </a>
              </Button>
            </motion.div>

            <motion.div
              whileHover={prefersReducedMotion ? undefined : { y: -2 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.2, ease: WAVE_EASE }}
              className="w-full sm:w-auto"
            >
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full border-white/40 bg-black/25 text-white backdrop-blur-xs hover:border-white/70 hover:bg-white/15 hover:text-white sm:w-auto"
              >
                <a
                  href="#social-runs"
                  onClick={(event) => {
                    if (smoothScrollToSection("social-runs")) {
                      event.preventDefault();
                    }
                  }}
                >
                  {copy.hero.secondaryCta}
                </a>
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
