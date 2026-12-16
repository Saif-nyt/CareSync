import { Suspense } from "react";

import { SpecialistsBrowser } from "@/components/specialists/specialists-browser";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getBookableSpecialists } from "@/data/specialists";

export const metadata = {
  title: "Find specialists",
  description:
    "Browse credential-verified cardiologists, neurologists, paediatricians, dermatologists, orthopaedic surgeons and physicians. Filter by department, location and consultation fee.",
};

function BrowserSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <Skeleton className="h-96 rounded-lg" />
      <div className="grid gap-6 sm:grid-cols-2">
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-72 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

/**
 * Specialist catalogue.
 *
 * Only verified practitioners are listed (business rule BR-38). The filter UI
 * reads its initial state from the query string, which is why the interactive
 * part sits inside a Suspense boundary.
 */
export default function SpecialistsPage() {
  const bookable = getBookableSpecialists();

  return (
    <>
      <PageHeader
        eyebrow="Specialist catalogue"
        title="Find a specialist and see their real availability"
        description="Every practitioner listed here has had their medical licence and qualifications reviewed. Compare fees, consultation mode and location before you book."
      />

      <Container className="py-10 sm:py-14">
        <Suspense fallback={<BrowserSkeleton />}>
          <SpecialistsBrowser specialists={bookable} />
        </Suspense>
      </Container>
    </>
  );
}
