import { FeaturesSection } from "@/components/landing/features-section";
import { LandingFooter } from "@/components/landing/footer";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works";
import { HowToUseSection } from "@/components/landing/how-to-use-section";
import { InteractiveRoadmapDemo } from "@/components/landing/interactive-roadmap-demo";
import { LandingNavbar } from "@/components/landing/navbar";
import { PricingAndCtaSection } from "@/components/landing/pricing-cta";
import { WorkspacePreview } from "@/components/landing/workspace-preview";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <LandingNavbar />
      <main className="flex-1">
        <HeroSection />
        <InteractiveRoadmapDemo />
        <WorkspacePreview />
        <HowToUseSection />
        <FeaturesSection />
        <HowItWorksSection />
        <PricingAndCtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
