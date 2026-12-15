"use client";

import Image from "next/image";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { Reveal } from "@/components/public/motion-primitives";
import { cn } from "@/lib/utils";

interface PartnerItem {
  id: string;
  name: string;
  logoSrc: string;
  width: number;
  height: number;
  imgClassName: string;
  frameClassName?: string;
  accentClass: string;
}

const WAVE_PARTNERS: PartnerItem[] = [
  {
    id: "onus",
    name: "ONUS Private Fitness",
    logoSrc: "/images/partners/onus.png",
    width: 480,
    height: 220,
    imgClassName: "h-8 w-auto sm:h-9",
    frameClassName:
      "inline-flex items-center justify-center rounded-lg bg-[#0A0D14] px-3 py-1.5",
    accentClass: "hover:border-[#EA580C]/45 hover:shadow-[#EA580C]/10",
  },
  {
    id: "coolmate",
    name: "Coolmate",
    logoSrc: "/images/partners/coolmate.svg",
    width: 908,
    height: 544,
    imgClassName: "h-12 w-auto sm:h-[52px]",
    accentClass: "hover:border-foreground/35 hover:shadow-foreground/8",
  },
  {
    id: "danang-runners",
    name: "Đà Nẵng Runners",
    logoSrc: "/images/partners/danang-runners.png",
    width: 480,
    height: 352,
    imgClassName: "h-12 w-auto sm:h-[54px]",
    accentClass: "hover:border-foreground/35 hover:shadow-foreground/8",
  },
  {
    id: "137-degrees",
    name: "137 Degrees",
    logoSrc: "/images/partners/137-degrees.png",
    width: 320,
    height: 320,
    imgClassName: "h-13 w-13 rounded-md sm:h-14 sm:w-14",
    accentClass: "hover:border-[#CA8A04]/45 hover:shadow-[#CA8A04]/10",
  },
  {
    id: "p-coffee",
    name: "P-Coffee & Bakehouse",
    logoSrc: "/images/partners/p-coffee.png",
    width: 520,
    height: 162,
    imgClassName: "h-9 w-auto sm:h-10",
    accentClass: "hover:border-[#B25C2E]/45 hover:shadow-[#B25C2E]/10",
  },
  {
    id: "perfect-earth",
    name: "Perfect Earth",
    logoSrc: "/images/partners/perfect-earth.svg",
    width: 801,
    height: 447,
    imgClassName: "h-12 w-auto sm:h-[52px]",
    accentClass: "hover:border-[#0F8041]/45 hover:shadow-[#0F8041]/10",
  },
  {
    id: "4care-balance",
    name: "4 Care Balance Organic",
    logoSrc: "/images/partners/4care-balance.png",
    width: 415,
    height: 296,
    imgClassName: "h-12 w-auto sm:h-[52px]",
    accentClass: "hover:border-[#3D8B40]/45 hover:shadow-[#3D8B40]/10",
  },
];

// Repeat twice inside each half-track so ultra-wide screens never show a gap before loop reset.
const TRACK_ITEMS: Array<PartnerItem & { trackKey: string }> = [
  ...WAVE_PARTNERS.map((item) => ({ ...item, trackKey: `a-${item.id}` })),
  ...WAVE_PARTNERS.map((item) => ({ ...item, trackKey: `b-${item.id}` })),
];

function PartnerCard({
  partner,
  decorative = false,
}: {
  partner: PartnerItem;
  decorative?: boolean;
}) {
  return (
    <div
      aria-hidden={decorative || undefined}
      title={partner.name}
      className={cn(
        "group/card flex h-[80px] w-[188px] shrink-0 items-center justify-center rounded-xl border border-border/80 bg-background px-5 py-3 shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:h-[86px] sm:w-[212px] sm:px-6",
        partner.accentClass,
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center opacity-95 transition-all duration-300 group-hover/card:scale-[1.03] group-hover/card:opacity-100",
          partner.frameClassName,
        )}
      >
        <Image
          src={partner.logoSrc}
          alt={decorative ? "" : partner.name}
          width={partner.width}
          height={partner.height}
          unoptimized
          loading="eager"
          draggable={false}
          className={cn("select-none object-contain", partner.imgClassName)}
        />
      </span>
    </div>
  );
}

export function SponsorsMarqueeSection() {
  const { copy } = useLandingLocale();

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
              <PartnerCard
                key={`primary-${item.trackKey}`}
                partner={item}
                decorative={index >= WAVE_PARTNERS.length}
              />
            ))}
          </div>

          {/* Seamless duplicate loop half */}
          <div
            aria-hidden="true"
            className="flex shrink-0 items-center gap-4 pr-4 sm:gap-5 sm:pr-5"
          >
            {TRACK_ITEMS.map((item) => (
              <PartnerCard
                key={`clone-${item.trackKey}`}
                partner={item}
                decorative
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
