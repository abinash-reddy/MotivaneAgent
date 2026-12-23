import React from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HeroPromptSection, StaticLandingSections } from "@/components/landing/LandingSections";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-day text-ink">
      <SiteHeader theme="night" />
      <main className="flex-1">
        <HeroPromptSection />
        <StaticLandingSections />
      </main>
      <SiteFooter />
    </div>
  );
}
