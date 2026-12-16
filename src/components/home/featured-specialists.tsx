import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { SpecialistCard } from "@/components/specialists/specialist-card";
import { buttonClasses } from "@/components/ui/button";
import { Container, Section, SectionHeading } from "@/components/ui/container";
import { getFeaturedSpecialists } from "@/data/specialists";

/**
 * Featured specialists rail.
 *
 * Placeholder for `GET /api/doctors/search?sort=rating_desc&limit=4`, which is
 * the same compound query the catalogue page will use. Only verified
 * practitioners are eligible (BR-38).
 */
export function FeaturedSpecialists() {
  const featured = getFeaturedSpecialists(4);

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

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {featured.map((specialist) => (
            <li key={specialist.id} className="h-full">
              <SpecialistCard specialist={specialist} variant="compact" />
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
