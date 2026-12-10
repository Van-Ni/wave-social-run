import { HeroSection } from "@/components/public/hero-section";
import { HomepageCountdownSection } from "@/components/public/homepage-countdown-section";
import { HomepageRegistrationSection } from "@/components/public/homepage-registration-section";
import { SocialRunsShowcase } from "@/components/public/social-runs-showcase";
import { SponsorsMarqueeSection } from "@/components/public/sponsors-marquee-section";
import { listPublicPublishedEvents } from "@/services/registration.service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { featuredEvent } = await listPublicPublishedEvents();

  return (
    <>
      {/* Section 1: WAVE Photo Banner & Community Introduction */}
      <HeroSection />

      {/* Section 1.5: Partners & Sponsors Infinite Marquee */}
      <SponsorsMarqueeSection />

      {/* Section 2: Dedicated Countdown & Event Info (live from Neon DB) */}
      <HomepageCountdownSection featuredEvent={featuredEvent} />

      {/* Section 3: Dedicated Dynamic Registration Form (live from Neon DB) */}
      <HomepageRegistrationSection featuredEvent={featuredEvent} />

      {/* Section 4: WAVE Social Runs & Photo Showcase */}
      <SocialRunsShowcase />
    </>
  );
}
