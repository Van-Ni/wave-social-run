import { HeroSection } from "@/components/public/hero-section";
import { HomepageCountdownSection } from "@/components/public/homepage-countdown-section";
import { HomepageRegistrationSection } from "@/components/public/homepage-registration-section";
import { SocialRunsShowcase } from "@/components/public/social-runs-showcase";
import {
  getMockUpcomingEvents,
  MOCK_SOCIAL_RUN_HIGHLIGHTS,
} from "@/lib/mock-data";

export default function HomePage() {
  const featuredEvent = getMockUpcomingEvents()[0]!;

  return (
    <>
      {/* Section 1: WAVE Photo Banner & Community Introduction */}
      <HeroSection />

      {/* Section 2: Dedicated Countdown & Event Info (Sun 20.12 · ONUS) */}
      <HomepageCountdownSection featuredEvent={featuredEvent} />

      {/* Section 3: Dedicated Registration Form */}
      <HomepageRegistrationSection featuredEvent={featuredEvent} />

      {/* Section 4: WAVE Social Runs & Photo Showcase */}
      <SocialRunsShowcase runs={MOCK_SOCIAL_RUN_HIGHLIGHTS} />
    </>
  );
}
