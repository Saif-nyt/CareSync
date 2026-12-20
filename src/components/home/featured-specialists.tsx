import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { SpecialistCard } from "@/components/specialists/specialist-card";
import { buttonClasses } from "@/components/ui/button";
import { Container, Section, SectionHeading } from "@/components/ui/container";
import type { DoctorSummary, Paginated } from "@/lib/api";
import { serverGet } from "@/lib/server-api";

/**
 * Featured specialists rail, read from the same compound search the catalogue
 * uses (`GET /api/doctors/search?sort=rating_desc&limit=4`). Only verified
 * practitioners are returned by the API (BR-38).
 */
export async function FeaturedSpecialists() {
  const data = await serverGet<Paginated<DoctorSummary>>(
    "/api/doctors/search?sort=rating_desc&limit=4&page=1",
  );
  const featured = data?.items ?? [];

  return (
    <Section id="featured">
      <Container>
        <SectionHeading
          eyebrow="Featured specialists"
          title="Highly rated practitioners, verified before listing"
          description="Every profile below has had its medical licence and qualifications reviewed by the CareSync clinical team."
          action={
            <Link href="/specialists" className={buttonClasses({ variant: "outline", size: "sm" })}>
              Browse all specialists
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />

        {featured.length === 0 ? (
          <div className="mt-10 rounded-lg border border-dashed border-border-strong bg-surface-muted p-8 text-center">
            <p className="text-sm font-medium">No verified specialists are listed yet</p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Practitioner profiles appear here as soon as they pass credential review. Check the full
              catalogue, or register your practice to join.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href="/specialists" className={buttonClasses({ variant: "outline", size: "sm" })}>
                Open the catalogue
              </Link>
              <Link href="/register?type=doctor" className={buttonClasses({ size: "sm" })}>
                Register as a specialist
              </Link>
            </div>
          </div>
        ) : (
          <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {featured.map((specialist) => (
              <li key={specialist._id} className="h-full">
                <SpecialistCard specialist={specialist} variant="compact" />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </Section>
  );
}
