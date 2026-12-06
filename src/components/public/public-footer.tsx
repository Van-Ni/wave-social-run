"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail } from "lucide-react";
import { useLandingLocale } from "@/components/public/landing-locale-provider";
import { Reveal } from "@/components/public/motion-primitives";
import { WaveSocialLinks } from "@/components/public/wave-social-links";
import { WaveLogo } from "@/components/shared/wave-logo";
import { smoothScrollToSection } from "@/lib/smooth-scroll";
import { WAVE_BRAND } from "@/lib/wave-brand";

export function PublicFooter() {
  const pathname = usePathname();
  const { copy } = useLandingLocale();
  const f = copy.footer;

  return (
    <footer className="border-t border-border bg-[var(--wave-ink)] text-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
        <Reveal>
          <div className="grid gap-10 md:grid-cols-12">
            <div className="space-y-4 md:col-span-6">
              <div className="flex items-center gap-3">
                <WaveLogo variant="white" size="md" />
                <span className="border-l border-white/20 pl-3 text-xs font-bold uppercase tracking-[0.2em] text-white/70">
                  {WAVE_BRAND.tagline}
                </span>
              </div>
              <p className="font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-white/90">
                {WAVE_BRAND.slogan}
              </p>
              <p className="max-w-md text-sm leading-relaxed text-white/75">
                {f.description}
              </p>
              <WaveSocialLinks variant="on-dark" iconOnly />
            </div>

            <div className="space-y-3 md:col-span-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/50">
                {f.exploreHeading}
              </p>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li>
                  <Link href="/" className="transition-colors hover:text-white">
                    {f.exploreHome}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#register-now"
                    onClick={(event) => {
                      if (pathname === "/" && smoothScrollToSection("register-now")) {
                        event.preventDefault();
                      }
                    }}
                    className="transition-colors hover:text-white"
                  >
                    {f.exploreRegister}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#social-runs"
                    onClick={(event) => {
                      if (pathname === "/" && smoothScrollToSection("social-runs")) {
                        event.preventDefault();
                      }
                    }}
                    className="transition-colors hover:text-white"
                  >
                    {f.exploreRuns}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 md:col-span-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/50">
                {f.contactHeading}
              </p>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li>
                  <a
                    href={`mailto:${WAVE_BRAND.email}`}
                    className="inline-flex items-center gap-2 transition-colors hover:text-white"
                  >
                    <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{WAVE_BRAND.email}</span>
                  </a>
                </li>
                <li>
                  <Link
                    href="/admin"
                    className="transition-colors hover:text-white"
                  >
                    {f.adminDashboard}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/admin/login"
                    className="transition-colors hover:text-white"
                  >
                    {f.adminLogin}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} {WAVE_BRAND.fullName}. All rights
              reserved.
            </p>
            <p className="font-mono-tabular uppercase tracking-wider">
              {WAVE_BRAND.cityEn} · ICT (UTC+7)
            </p>
          </div>
        </Reveal>
      </div>
    </footer>
  );
}
