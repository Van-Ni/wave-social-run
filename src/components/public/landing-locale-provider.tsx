"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { LANDING_COPY, type LandingLocale } from "@/lib/landing-i18n";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "wave-landing-locale";

interface LandingLocaleContextValue {
  locale: LandingLocale;
  setLocale: (locale: LandingLocale) => void;
  copy: (typeof LANDING_COPY)[LandingLocale];
}

const LandingLocaleContext = createContext<LandingLocaleContextValue>({
  locale: "vi",
  setLocale: () => undefined,
  copy: LANDING_COPY.vi,
});

export function LandingLocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LandingLocale>("vi");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "vi" || saved === "en") {
        setLocaleState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage errors in restricted browser contexts.
    }
  }, []);

  function setLocale(next: LandingLocale) {
    setLocaleState(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors.
    }
  }

  const value = useMemo<LandingLocaleContextValue>(
    () => ({
      locale,
      setLocale,
      copy: LANDING_COPY[locale],
    }),
    [locale],
  );

  return (
    <LandingLocaleContext.Provider value={value}>
      {children}
    </LandingLocaleContext.Provider>
  );
}

export function useLandingLocale(): LandingLocaleContextValue {
  return useContext(LandingLocaleContext);
}

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale, copy } = useLandingLocale();

  return (
    <div
      role="group"
      aria-label={copy.nav.switchLanguage}
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-muted/60 p-0.5",
        className,
      )}
    >
      {(["vi", "en"] as const).map((lang) => {
        const active = locale === lang;
        return (
          <button
            key={lang}
            type="button"
            onClick={() => setLocale(lang)}
            aria-pressed={active}
            className={cn(
              "font-mono-tabular h-7 cursor-pointer rounded-full px-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-[var(--wave-tide)] text-white"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {lang}
          </button>
        );
      })}
    </div>
  );
}

