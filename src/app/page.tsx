import { CtaBand } from "@/components/home/cta-band";
import { DepartmentGrid } from "@/components/home/department-grid";
import { FeaturedSpecialists } from "@/components/home/featured-specialists";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { TrustSection } from "@/components/home/trust-metrics";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedSpecialists />
      <DepartmentGrid />
      <HowItWorks />
      <TrustSection />
      <CtaBand />
    </>
  );
}
