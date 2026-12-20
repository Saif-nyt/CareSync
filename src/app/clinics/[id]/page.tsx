import { Building2, Clock3, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SpecialistCard } from "@/components/specialists/specialist-card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { ClinicDetail } from "@/lib/api";
import { serverGet } from "@/lib/server-api";

interface ClinicPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ClinicPageProps) {
  const { id } = await params;
  const clinic = await serverGet<ClinicDetail>(`/api/clinics/${encodeURIComponent(id)}`);

  if (!clinic) return { title: "Clinic not found" };

  return {
    title: `${clinic.name} — Verified clinic`,
    description: clinic.description,
  };
}

function ClinicDetailSkeleton() {
  return (
    <Container className="py-12">
      <Skeleton className="h-4 w-48" />
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
        <Skeleton className="h-64 rounded-lg" />
      </div>
    </Container>
  );
}

async function ClinicDetailView({ params }: ClinicPageProps) {
  const { id } = await params;
  const clinic = await serverGet<ClinicDetail>(`/api/clinics/${encodeURIComponent(id)}`);

  if (!clinic) notFound();

  return (
    <>
      <div className="border-b border-border bg-surface-muted">
        <Container className="py-10 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <li>
                <Link href="/" className="-mx-2 inline-flex min-h-11 items-center px-2 underline-offset-4 hover:text-foreground hover:underline sm:mx-0 sm:min-h-0 sm:px-0">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/clinics" className="-mx-2 inline-flex min-h-11 items-center px-2 underline-offset-4 hover:text-foreground hover:underline sm:mx-0 sm:min-h-0 sm:px-0">
                  Clinics
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-medium text-foreground">{clinic.name}</li>
            </ol>
          </nav>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{clinic.name}</h1>
              <Badge tone="success">Verified clinic</Badge>
            </div>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {clinic.description}
            </p>
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
              <span>
                {clinic.address}
                {clinic.area ? `, ${clinic.area}` : ""}, {clinic.city}
              </span>
            </p>
          </div>
        </Container>
      </div>

      <Container className="py-10 sm:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-labelledby="clinic-doctors">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="clinic-doctors" className="text-xl font-semibold tracking-tight">
                  Practitioners at this clinic
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Only verified, active practitioners are listed.
                </p>
              </div>
              <Link
                href="/specialists"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                Browse all specialists
              </Link>
            </div>

            {clinic.doctors.length === 0 ? (
              <EmptyState
                className="mt-6"
                icon={Building2}
                title="No practitioners listed yet"
                description="Verified practitioners who select this clinic on their professional profile will appear here."
              />
            ) : (
              <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                {clinic.doctors.map((doctor) => (
                  <li key={doctor._id}>
                    <SpecialistCard specialist={doctor} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="size-4 text-primary-600" aria-hidden="true" />
                  Clinic information
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Address
                  </p>
                  <p className="mt-1.5 leading-relaxed">
                    {clinic.address}
                    <br />
                    {clinic.area ? `${clinic.area}, ` : ""}
                    {clinic.city}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Phone
                  </p>
                  <p className="mt-1.5 flex items-center gap-2">
                    <Phone className="size-3.5 text-ink-400" aria-hidden="true" />
                    {clinic.phone}
                  </p>
                </div>
                {clinic.email ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      Email
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 break-all">
                      <Mail className="size-3.5 shrink-0 text-ink-400" aria-hidden="true" />
                      {clinic.email}
                    </p>
                  </div>
                ) : null}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Opening hours
                  </p>
                  <p className="mt-1.5 flex items-center gap-2">
                    <Clock3 className="size-3.5 text-ink-400" aria-hidden="true" />
                    {clinic.hours || "Not listed"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Facilities
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {clinic.facilities.length > 0 ? (
                      clinic.facilities.map((facility) => (
                        <Badge key={facility} tone="neutral">
                          {facility}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-muted-foreground">Not listed</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </Container>
    </>
  );
}

export default function ClinicPage({ params }: ClinicPageProps) {
  return (
    <Suspense fallback={<ClinicDetailSkeleton />}>
      <ClinicDetailView params={params} />
    </Suspense>
  );
}
