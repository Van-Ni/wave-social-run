"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { WAVE_EASE } from "@/components/public/motion-primitives";
import { cn } from "@/lib/utils";

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isOver: boolean;
}

function computeCountdown(targetMs: number, nowMs: number): CountdownParts {
  const diff = Math.max(0, targetMs - nowMs);
  if (diff === 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isOver: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isOver: false };
}

function padTwo(value: number): string {
  return String(value).padStart(2, "0");
}

interface EventCountdownProps {
  targetDateUtc: string;
  label?: string;
  onDark?: boolean;
  className?: string;
}

export function EventCountdown({
  targetDateUtc,
  label,
  onDark = true,
  className,
}: EventCountdownProps) {
  const { copy } = useLandingLocale();
  const targetMs = new Date(targetDateUtc).getTime();
  const [parts, setParts] = useState<CountdownParts | null>(null);

  useEffect(() => {
    const update = () => {
      setParts(computeCountdown(targetMs, Date.now()));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [targetMs]);

  const activeLabel = label ?? copy.countdown.label;

  const blocks = [
    {
      key: "days",
      unit: copy.countdown.units.days,
      value: parts ? padTwo(parts.days) : "--",
    },
    {
      key: "hours",
      unit: copy.countdown.units.hours,
      value: parts ? padTwo(parts.hours) : "--",
    },
    {
      key: "minutes",
      unit: copy.countdown.units.minutes,
      value: parts ? padTwo(parts.minutes) : "--",
    },
    {
      key: "seconds",
      unit: copy.countdown.units.seconds,
      value: parts ? padTwo(parts.seconds) : "--",
    },
  ];

  return (
    <div className={cn("space-y-2.5", className)}>
      <p
        className={cn(
          "font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.18em]",
          onDark ? "text-white/75" : "text-muted-foreground",
        )}
      >
        {parts?.isOver ? copy.countdown.started : activeLabel}
      </p>

      <div
        role="timer"
        aria-live="off"
        aria-label={activeLabel}
        className="grid grid-cols-4 gap-2 sm:gap-2.5"
      >
        {blocks.map((block, index) => (
          <motion.div
            key={block.key}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{
              duration: 0.42,
              delay: index * 0.06,
              ease: WAVE_EASE,
            }}
            className={cn(
              "rounded-md border px-2 py-2.5 text-center sm:px-3 sm:py-3",
              onDark
                ? "border-white/25 bg-[var(--wave-ink)]/45 text-white"
                : "border-border bg-muted/60 text-foreground",
            )}
          >
            <div className="relative h-7 overflow-hidden sm:h-9">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={block.value}
                  initial={{ y: -12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 12, opacity: 0 }}
                  transition={{ duration: 0.2, ease: WAVE_EASE }}
                  className="font-mono-tabular text-2xl font-bold leading-7 tracking-tight sm:text-3xl sm:leading-9"
                >
                  {block.value}
                </motion.p>
              </AnimatePresence>
            </div>
            <p
              className={cn(
                "mt-1.5 text-[10px] font-semibold uppercase tracking-widest sm:text-[11px]",
                onDark ? "text-white/70" : "text-muted-foreground",
              )}
            >
              {block.unit}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
