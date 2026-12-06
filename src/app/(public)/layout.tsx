import type { ReactNode } from "react";
import { LandingLocaleProvider } from "@/components/public/landing-locale-provider";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicNavbar } from "@/components/public/public-navbar";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <LandingLocaleProvider>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <PublicNavbar />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <PublicFooter />
      </div>
    </LandingLocaleProvider>
  );
}
