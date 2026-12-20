import { Building2, Clock3, MapPin, Phone, Stethoscope } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import type { ClinicSummary } from "@/lib/api";
import { serverGet } from "@/lib/server-api";

export const metadata = {
  title: "Verified clinics",
  description:
    "Browse clinics whose address, contact details and facilities have been reviewed and approved by CareSync.",
};

function ClinicsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((key) => (
        <Skeleton key={key} className="h-72 rounded-lg" />
      ))}
    </div>
  );
}

async function ClinicsDirectory() {
  const clinics = await serverGet<{ items: ClinicSummary[] }>("/api/clinics?limit=48");

  if (!clinics) {
    return (
      <EmptyState
        icon={Building2}
        title="Clinics are unavailable right now"
        description="The clinic directory could not be loaded. Please try again in a moment."
        action={
          <Link href="/clinics" className={buttonClasses({ size: "md" })}>
            Try again
          </Link>
        }
      />
    );
  }

  if (clinics.items.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="No verified clinics are listed yet"
        description="Clinics appear here once they register a clinic account and complete admin verification."
        action={
          <Link href="/register?type=clinic" className={buttonClasses({ size: "md" })}>
            Register a clinic
          </Link>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        {clinics.items.length} verified clinic{clinics.items.length === 1 ? "" : "s"} on CareSync.
      </p>

      <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {clinics.items.map((clinic) => (
          <li key={clinic._id}>
            <Card className="flex h-full flex-col">
              <CardContent className="flex flex-1 flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold leading-snug tracking-tight">
                      <Link
                        href={`/clinics/${clinic._id}`}
                        className="-my-3 inline-block min-w-11 rounded py-3 underline-offset-4 hover:text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:my-0 sm:py-0 dark:hover:text-primary-300"
                      >
                        {clinic.name}
                      </Link>
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {clinic.area ? `${clinic.area}, ` : ""}
                        {clinic.city}
                      </span>
                    </p>
                  </div>
                  <Badge tone="success">Verified clinic</Badge>
                </div>

                <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                  {clinic.description}
                </p>

                {clinic.facilities.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {clinic.facilities.slice(0, 4).map((facility) => (
                      <Badge key={facility} tone="neutral">
                        {facility}
                      </Badge>
                    ))}
                    {clinic.facilities.length > 4 ? (
                      <Badge tone="neutral">+{clinic.facilities.length - 4}</Badge>
                    ) : null}
                  </div>
                ) : null}

                <dl className="mt-auto space-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
                  <div className="flex items-start gap-2">
                    <Phone className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <dt className="sr-only">Phone</dt>
                    <dd>{clinic.phone}</dd>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock3 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <dt className="sr-only">Opening hours</dt>
                    <dd>{clinic.hours || "Opening hours not listed"}</dd>
                  </div>
                </dl>

                <Link
                  href={`/clinics/${clinic._id}`}
                  className={buttonClasses({ variant: "outline", size: "sm", className: "self-start" })}
                >
                  <Stethoscope className="size-4" aria-hidden="true" />
                  View clinic
                </Link>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ClinicsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Clinic directory"
        title="Verified clinics and their practitioners"
        description="Every clinic listed here has submitted its address, contact details and facilities for administrator review. Open a clinic to see the verified practitioners affiliated with it."
      />

      <Container className="py-10 sm:py-14">
        <Suspense fallback={<ClinicsSkeleton />}>
          <ClinicsDirectory />
        </Suspense>
      </Container>
    </>
  );
}
