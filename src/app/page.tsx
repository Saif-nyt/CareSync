import { Suspense } from "react";

import { CtaBand } from "@/components/home/cta-band";
import { DepartmentGrid } from "@/components/home/department-grid";
import { FeaturedSpecialists } from "@/components/home/featured-specialists";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { TrustSection } from "@/components/home/trust-metrics";
import { Container, Section } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";

function FeaturedSkeleton() {
  return (
    <Section>
      <Container>
        <Skeleton className="h-8 w-64" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-64 rounded-lg" />
          ))}
        </div>
      </Container>
    </Section>
  );
}

function DepartmentsSkeleton() {
  return (
    <Section className="border-y border-border bg-surface-muted">
      <Container>
        <Skeleton className="mx-auto h-8 w-64" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-44 rounded-lg" />
          ))}
        </div>
      </Container>
    </Section>
  );
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <Suspense fallback={<FeaturedSkeleton />}>
        <FeaturedSpecialists />
      </Suspense>
      <Suspense fallback={<DepartmentsSkeleton />}>
        <DepartmentGrid />
      </Suspense>
      <HowItWorks />
      <TrustSection />
      <CtaBand />
    </>
  );
}
