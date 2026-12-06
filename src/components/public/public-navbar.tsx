"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownRight, Menu, X } from "lucide-react";
import {
  LanguageToggle,
  useLandingLocale,
} from "@/components/public/landing-locale-provider";
import {
  ScrollProgressBar,
  WAVE_EASE,
} from "@/components/public/motion-primitives";
import { WaveSocialLinks } from "@/components/public/wave-social-links";
import { WaveLogo } from "@/components/shared/wave-logo";
import { Button } from "@/components/ui/button";
import { smoothScrollToSection } from "@/lib/smooth-scroll";
import { cn } from "@/lib/utils";

export function PublicNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { copy } = useLandingLocale();

  const navLinks = [
    { href: "/", label: copy.nav.home, sectionId: null },
    { href: "/#register-now", label: copy.nav.register, sectionId: "register-now" },
    { href: "/#social-runs", label: copy.nav.socialRuns, sectionId: "social-runs" },
  ] as const;

  function handleSectionLinkClick(
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: string | null,
    closeMobile = false,
  ) {
    if (closeMobile) {
      setMobileOpen(false);
    }
    if (!sectionId || pathname !== "/") {
      return;
    }
    event.preventDefault();
    if (closeMobile) {
      window.setTimeout(() => {
        smoothScrollToSection(sectionId);
      }, 160);
    } else {
      smoothScrollToSection(sectionId);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="WAVE Hub"
        >
          <WaveLogo variant="tide" size="md" priority />
          <span className="hidden border-l border-border pl-2.5 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground sm:inline">
            Danang
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {navLinks.map((link) => {
            const isActive = link.href === "/" && pathname === "/";

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={(event) =>
                  handleSectionLinkClick(event, link.sectionId)
                }
                className={cn(
                  "text-sm font-semibold tracking-tight transition-colors hover:text-primary",
                  isActive ? "text-primary" : "text-foreground/80",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <WaveSocialLinks variant="on-light" iconOnly />
          <div className="h-5 w-px bg-border" aria-hidden="true" />
          <LanguageToggle />
          <Button asChild size="sm">
            <Link
              href="/#register-now"
              onClick={(event) =>
                handleSectionLinkClick(event, "register-now")
              }
            >
              {copy.nav.ctaDesktop}
              <ArrowDownRight className="size-4" />
            </Link>
          </Button>
        </div>

        <div className="flex items-center gap-1.5 md:hidden">
          <LanguageToggle />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-nav"
            aria-label={mobileOpen ? copy.nav.closeMenu : copy.nav.openMenu}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
          </Button>
        </div>
      </div>

      <ScrollProgressBar />

      <AnimatePresence initial={false}>
        {mobileOpen ? (
          <motion.div
            id="public-mobile-nav"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: WAVE_EASE }}
            className="overflow-hidden border-t border-border bg-background md:hidden"
          >
            <div className="px-4 py-4">
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-1"
              >
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={(event) =>
                      handleSectionLinkClick(event, link.sectionId, true)
                    }
                    className="flex min-h-11 items-center rounded-md px-3 text-base font-semibold text-foreground transition-colors hover:bg-muted"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-md px-3 text-base font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {copy.nav.adminPortal}
                </Link>
              </nav>

              <div className="mt-4 space-y-3 border-t border-border pt-4">
                <Button asChild size="lg" className="w-full">
                  <Link
                    href="/#register-now"
                    onClick={(event) =>
                      handleSectionLinkClick(event, "register-now", true)
                    }
                  >
                    {copy.nav.ctaMobile}
                    <ArrowDownRight className="size-4" />
                  </Link>
                </Button>
                <div className="flex justify-center pt-1">
                  <WaveSocialLinks variant="on-light" iconOnly />
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
