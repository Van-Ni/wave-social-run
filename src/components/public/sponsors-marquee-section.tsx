"use client";

import type { ReactNode } from "react";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { Reveal } from "@/components/public/motion-primitives";
import { WaveLogo } from "@/components/shared/wave-logo";
import { cn } from "@/lib/utils";

interface SponsorItem {
  id: string;
  name: string;
  roleVi: string;
  roleEn: string;
  accentClass: string;
  renderMark: () => ReactNode;
}

function GarminBrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 28 24"
        fill="none"
        aria-hidden="true"
        className="h-5 w-auto shrink-0"
      >
        <path
          d="M14 1.5L26.5 22.5H1.5L14 1.5Z"
          fill="#007CC3"
        />
      </svg>
      <span className="font-display text-lg font-extrabold tracking-[0.18em] text-[#0A0D14]">
        GARMIN
      </span>
    </span>
  );
}

function CoolmateBrandMark() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="size-5 shrink-0 text-[#0A0D14]"
      >
        <path
          d="M12 3V21M3 12H21"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="square"
        />
      </svg>
      <span className="inline-flex items-center gap-1 font-display text-base font-extrabold tracking-[0.08em] text-[#0A0D14]">
        <span>COOL</span>
        <span className="rounded-[3px] bg-[#0A0D14] px-1.5 py-0.5 text-[11px] font-bold tracking-[0.12em] text-white">
          MATE
        </span>
      </span>
    </span>
  );
}

function WaveBrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <WaveLogo variant="tide" size="sm" />
      <span className="font-mono-tabular border-l border-border pl-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
        Danang
      </span>
    </span>
  );
}

function OnusBrandMark() {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[#0A0D14] font-display text-xs font-extrabold text-white">
        O
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-base font-extrabold tracking-[0.14em] text-[#0A0D14]">
          ONUS
        </span>
        <span className="font-mono-tabular mt-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Private Fitness
        </span>
      </span>
    </span>
  );
}

function DanangRunnersBrandMark() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg
        viewBox="0 0 26 24"
        fill="none"
        aria-hidden="true"
        className="h-5 w-auto shrink-0 text-[#F97316]"
      >
        <path
          d="M2 16.5C6.5 16.5 8.5 7 14 7C18 7 19.5 12 24 12"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M4 20.5C8.5 20.5 10.5 13 16 13C19.2 13 20.8 16 24 16"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-display text-sm font-extrabold uppercase italic tracking-[0.06em] text-[#0A0D14]">
          Danang
        </span>
        <span className="font-mono-tabular text-[9px] font-bold uppercase tracking-[0.2em] text-[#EA580C]">
          Runners
        </span>
      </span>
    </span>
  );
}

const WAVE_SPONSORS: SponsorItem[] = [
  {
    id: "garmin",
    name: "Garmin",
    roleVi: "Thiết bị thể thao",
    roleEn: "Sports Tech",
    accentClass: "hover:border-[#007CC3]/45 hover:shadow-[#007CC3]/10",
    renderMark: GarminBrandMark,
  },
  {
    id: "coolmate",
    name: "Coolmate",
    roleVi: "Trang phục chạy bộ",
    roleEn: "Running Apparel",
    accentClass: "hover:border-foreground/35 hover:shadow-foreground/8",
    renderMark: CoolmateBrandMark,
  },
  {
    id: "wave",
    name: "WAVE Hybrid Training Danang",
    roleVi: "Đơn vị tổ chức",
    roleEn: "Host Community",
    accentClass: "hover:border-primary/45 hover:shadow-[#0036FF]/10",
    renderMark: WaveBrandMark,
  },
  {
    id: "onus",
    name: "ONUS Private Fitness",
    roleVi: "Địa điểm & Phục hồi",
    roleEn: "Venue Partner",
    accentClass: "hover:border-foreground/35 hover:shadow-foreground/8",
    renderMark: OnusBrandMark,
  },
  {
    id: "danang-runners",
    name: "Danang Runners",
    roleVi: "Cộng đồng đồng hành",
    roleEn: "Community Partner",
    accentClass: "hover:border-[#F97316]/45 hover:shadow-[#F97316]/10",
    renderMark: DanangRunnersBrandMark,
  },
];

// Repeat twice inside each half-track so ultra-wide screens never show a gap before loop reset.
const TRACK_ITEMS: Array<SponsorItem & { trackKey: string }> = [
  ...WAVE_SPONSORS.map((item) => ({ ...item, trackKey: `a-${item.id}` })),
  ...WAVE_SPONSORS.map((item) => ({ ...item, trackKey: `b-${item.id}` })),
];

function SponsorCard({
  sponsor,
  isEn,
  decorative = false,
}: {
  sponsor: SponsorItem;
  isEn: boolean;
  decorative?: boolean;
}) {
  return (
    <div
      aria-hidden={decorative || undefined}
      className={cn(
        "group/card flex h-[72px] min-w-[228px] shrink-0 items-center justify-between gap-4 rounded-xl border border-border/80 bg-[var(--wave-surface)]/75 px-5 py-3 transition-all duration-300 hover:-translate-y-0.5 hover:bg-background hover:shadow-md sm:min-w-[248px] sm:px-6",
        sponsor.accentClass,
      )}
    >
      <div className="flex items-center opacity-90 transition-opacity duration-300 group-hover/card:opacity-100">
        {sponsor.renderMark()}
      </div>
      <span className="font-mono-tabular shrink-0 rounded-md border border-border/70 bg-background/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground transition-colors duration-300 group-hover/card:border-border group-hover/card:text-foreground">
        {isEn ? sponsor.roleEn : sponsor.roleVi}
      </span>
    </div>
  );
}

export function SponsorsMarqueeSection() {
  const { locale, copy } = useLandingLocale();
  const isEn = locale === "en";

  return (
    <section
      aria-label={copy.sponsors.eyebrow}
      className="relative overflow-hidden border-b border-border bg-background py-9 sm:py-11"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-primary"
            />
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-primary">
              {copy.sponsors.eyebrow}
            </p>
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {copy.sponsors.subtitle}
          </p>
        </Reveal>
      </div>

      {/* Seamless Infinite Marquee Track */}
      <div className="wave-marquee-group relative mt-6">
        {/* Soft editorial left/right edge fade masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-background via-background/90 to-transparent sm:w-24 md:w-32"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-background via-background/90 to-transparent sm:w-24 md:w-32"
        />

        <div className="animate-wave-marquee flex w-max items-center py-1">
          {/* Primary accessible track */}
          <div className="flex shrink-0 items-center gap-4 pr-4 sm:gap-5 sm:pr-5">
            {TRACK_ITEMS.map((item, index) => (
              <SponsorCard
                key={`primary-${item.trackKey}`}
                sponsor={item}
                isEn={isEn}
                decorative={index >= WAVE_SPONSORS.length}
              />
            ))}
          </div>

          {/* Seamless duplicate loop half */}
          <div
            aria-hidden="true"
            className="flex shrink-0 items-center gap-4 pr-4 sm:gap-5 sm:pr-5"
          >
            {TRACK_ITEMS.map((item) => (
              <SponsorCard
                key={`clone-${item.trackKey}`}
                sponsor={item}
                isEn={isEn}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
