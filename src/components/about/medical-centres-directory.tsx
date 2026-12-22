"use client";

import { Building2, Handshake, MapPin, RefreshCw, ShieldCheck, Stethoscope } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { ClinicSummary } from "@/lib/api";
import { listClinics } from "@/lib/endpoints";
import { useAsyncData } from "@/lib/use-async-data";

const DIRECTORY_LIMIT = 6;
const MAX_FACILITIES = 4;

function DirectorySkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading medical centres…</span>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <div key={key} className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/5" />
                <Skeleton className="h-3.5 w-2/5" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <div className="mt-4 space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-3/5" />
            </div>
            <div className="mt-4 flex gap-1.5">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-14 rounded-full" />
            </div>
            <div className="mt-5 space-y-3 border-t border-border pt-4">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-9 w-28 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ClinicCard({ clinic }: { clinic: ClinicSummary }) {
  const verified = clinic.verificationStatus === "VERIFIED";
  const location = [clinic.area, clinic.city].filter(Boolean).join(", ");
  const facilities = clinic.facilities ?? [];

  return (
    <li className="h-full">
      <Card className="flex h-full flex-col">
        <CardContent className="flex flex-1 flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-semibold leading-snug tracking-tight">
                <Link
                  href={`/clinics/${clinic._id}`}
                  className="-my-3 inline-block min-w-11 rounded py-3 underline-offset-4 hover:text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:my-0 sm:py-0 dark:hover:text-primary-300"
                >
                  <span className="break-words">{clinic.name}</span>
                </Link>
              </h3>
              <p className="mt-1.5 flex items-start gap-1.5 text-xs text-muted-foreground">
                <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>{location || "Location not listed"}</span>
              </p>
            </div>
            <Badge tone={verified ? "success" : "neutral"} className="shrink-0">
              {verified ? (
                <>
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Verified clinic
                </>
              ) : (
                "Listed medical centre"
              )}
            </Badge>
          </div>

          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {clinic.description || "No description has been published for this centre yet."}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {facilities.length > 0 ? (
              <>
                {facilities.slice(0, MAX_FACILITIES).map((facility) => (
                  <Badge key={facility} tone="neutral">
                    {facility}
                  </Badge>
                ))}
                {facilities.length > MAX_FACILITIES ? (
                  <Badge tone="neutral">+{facilities.length - MAX_FACILITIES}</Badge>
                ) : null}
              </>
            ) : (
              <span className="text-xs text-muted-foreground">Facilities not listed yet</span>
            )}
          </div>

          <div className="mt-auto flex flex-col gap-3.5 border-t border-border pt-4">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <Handshake className="mt-0.5 size-3.5 shrink-0 text-primary-600" aria-hidden="true" />
              <span>
                <span className="font-semibold text-foreground">Partnership pending.</span> No formal
                partnership agreement is published for this centre.
              </span>
            </p>
            <Link
              href={`/clinics/${clinic._id}`}
              className={buttonClasses({ variant: "outline", size: "sm", className: "self-start" })}
            >
              <Stethoscope className="size-4" aria-hidden="true" />
              View centre
            </Link>
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

/**
 * Public medical centre directory for the About page.
 *
 * Reads the same public `/api/clinics` endpoint as the clinic directory, which
 * only returns verified, active clinics. Listing labels distinguish platform
 * verification from a formal partnership, and no partnership is implied.
 */
export function MedicalCentresDirectory() {
  const { data: clinics, error, isLoading, reload } = useAsyncData<ClinicSummary[]>(async () => {
    const result = await listClinics({ limit: DIRECTORY_LIMIT });
    return result.items;
  }, "about-medical-centres");

  if (isLoading && !clinics) return <DirectorySkeleton />;

  if (error && !clinics) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface-muted px-6 py-12 text-center"
      >
        <span className="mb-4 grid size-12 place-items-center rounded-full bg-danger-50 text-danger-600 dark:bg-danger-700/20 dark:text-danger-300">
          <Building2 className="size-6" aria-hidden="true" />
        </span>
        <h3 className="text-base font-semibold">Medical centre directory is unavailable</h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          We could not load the centre directory right now. Specialist search and appointment booking
          are unaffected.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Button variant="outline" size="sm" onClick={reload}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Try again
          </Button>
          <Link href="/specialists" className={buttonClasses({ variant: "ghost", size: "sm" })}>
            Browse specialists
          </Link>
        </div>
      </div>
    );
  }

  if (!clinics || clinics.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="The medical centre directory is expanding"
        description="No verified medical centres are listed yet. Centres appear here after they register and complete CareSync verification."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link href="/specialists" className={buttonClasses({ size: "sm" })}>
              Find a specialist
            </Link>
            <Link href="/register?type=clinic" className={buttonClasses({ variant: "outline", size: "sm" })}>
              Register a clinic
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {clinics.map((clinic) => (
          <ClinicCard key={clinic._id} clinic={clinic} />
        ))}
      </ul>

      <div className="rounded-lg border border-border bg-surface-muted p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          How directory labels work
        </p>
        <dl className="mt-3 grid grid-cols-1 gap-3 text-xs leading-relaxed text-muted-foreground sm:grid-cols-3">
          <div>
            <dt className="font-semibold text-foreground">Verified clinic</dt>
            <dd className="mt-1">
              CareSync has reviewed the centre&apos;s registration and contact details.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">Listed medical centre</dt>
            <dd className="mt-1">
              Registered on CareSync, but verification is not yet confirmed. These centres are not shown
              in the public directory.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">Partnership pending</dt>
            <dd className="mt-1">
              No formal partnership agreement is published. A directory listing is not an endorsement.
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
