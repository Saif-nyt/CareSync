import { Suspense } from "react";

import { SpecialistsBrowser } from "@/components/specialists/specialists-browser";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import type { Department } from "@/lib/api";
import { serverGet } from "@/lib/server-api";

export const metadata = {
  title: "Find specialists",
  description:
    "Browse credential-verified cardiologists, neurologists, paediatricians, dermatologists, orthopaedic surgeons and physicians. Filter by department, location and consultation fee.",
};

function BrowserSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <Skeleton className="h-96 rounded-lg" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-72 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

async function SpecialistsCatalog() {
  const departments = await serverGet<{ items: Department[] }>("/api/departments");

  return (
    <Suspense fallback={<BrowserSkeleton />}>
      <SpecialistsBrowser departments={departments?.items ?? []} />
    </Suspense>
  );
}

/**
 * Specialist catalogue.
 *
 * Only verified practitioners are returned by `GET /api/doctors/search`
 * (business rule BR-38). Department options come from `GET /api/departments`,
 * and the interactive browser reads its initial filters from the query string.
 */
export default function SpecialistsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Specialist catalogue"
        title="Find a specialist and see their real availability"
        description="Every practitioner listed here has had their medical licence and qualifications reviewed. Compare fees, consultation mode and location before you book."
      />

      <Container className="py-10 sm:py-14">
        <Suspense fallback={<BrowserSkeleton />}>
          <SpecialistsCatalog />
        </Suspense>
      </Container>
    </>
  );
}
