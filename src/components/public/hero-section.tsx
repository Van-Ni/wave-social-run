"use client";

import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { WaveLogo } from "@/components/shared/wave-logo";
import { Button } from "@/components/ui/button";
import { WAVE_BRAND } from "@/lib/wave-brand";

export function HeroSection() {
  const { copy } = useLandingLocale();

  return (
    <section className="relative isolate overflow-hidden border-b border-border bg-[var(--wave-ink)] text-white">
      <Image
        src="/images/wave-hero-banner.jpg"
        alt={copy.hero.bannerAlt}
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#061133]/92 via-[#081642]/78 to-[#061133]/55"
      />

      <div className="relative mx-auto flex min-h-[520px] max-w-6xl flex-col justify-end px-4 py-14 sm:min-h-[580px] sm:px-6 md:justify-center md:py-24">
        <div className="max-w-2xl space-y-6">
          <div className="inline-flex flex-wrap items-center gap-3 rounded-md border border-white/25 bg-[var(--wave-tide)]/90 px-3.5 py-2">
            <WaveLogo variant="white" size="sm" priority />
            <span className="border-l border-white/35 pl-3 text-xs font-bold uppercase tracking-[0.18em] text-white">
              {WAVE_BRAND.fullName}
            </span>
          </div>

          <div className="space-y-3">
            <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.22em] text-white/90 sm:text-sm">
              {copy.hero.eyebrow}
            </p>
            <h1 className="font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
              We Flow.
              <br />
              We Connect.
              <br />
              We WAVE.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              {copy.hero.description}
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <Button
              asChild
              variant="default"
              size="lg"
              className="w-full sm:w-auto"
            >
              <a href="#register-now">
                {copy.hero.primaryCta}
                <ArrowDown className="size-4" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full border-white/40 bg-black/25 text-white hover:bg-white/15 hover:text-white sm:w-auto"
            >
              <a href="#social-runs">{copy.hero.secondaryCta}</a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
