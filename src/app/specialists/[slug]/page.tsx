import {
  Briefcase,
  Building2,
  CalendarClock,
  GraduationCap,
  Info,
  Languages,
  MapPin,
  Stethoscope,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BookingPanelWithAuth } from "@/components/booking/booking-panel-with-auth";
import { StarRating } from "@/components/common/star-rating";
import { SaveSpecialistButton } from "@/components/specialists/save-specialist-button";
import {
  DemoProfileBadge,
  ModeBadges,
  VerificationBadge,
} from "@/components/specialists/verification-badge";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import type { Department, DoctorSummary, Review } from "@/lib/api";
import { formatFee } from "@/lib/format";
import { serverGet } from "@/lib/server-api";

interface SpecialistPageProps {
  params: Promise<{ slug: string }>;
}

interface PublicDoctor extends DoctorSummary {
  clinicName?: string | null;
}

export async function generateMetadata({ params }: SpecialistPageProps) {
  const { slug } = await params;
  const doctor = await serverGet<PublicDoctor>(`/api/doctors/${encodeURIComponent(slug)}`);

  if (!doctor) return { title: "Specialist not found" };

  return {
    title: `${doctor.name} — ${doctor.headline}`,
    description: doctor.bio,
  };
}

export default function SpecialistPage({ params }: SpecialistPageProps) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <SpecialistDetail params={params} />
    </Suspense>
  );
}

/**
 * Detail skeleton.
 *
 * `await params` sits inside a Suspense boundary so the static shell can be
 * served immediately and the profile streams in (Next.js instant navigation).
 */
function DetailSkeleton() {
  return (
    <Container className="py-12">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <Skeleton className="size-20 shrink-0 rounded-full" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-9/12" />
        </div>
        <Skeleton className="h-64 rounded-lg" />
      </div>
    </Container>
  );
}

async function SpecialistDetail({ params }: SpecialistPageProps) {
  const { slug } = await params;

  const [doctor, departments, reviews] = await Promise.all([
    serverGet<PublicDoctor>(`/api/doctors/${encodeURIComponent(slug)}`),
    serverGet<{ items: Department[] }>("/api/departments"),
    serverGet<{ items: Review[] }>(`/api/reviews/doctor/${encodeURIComponent(slug)}`),
  ]);

  if (!doctor) {
    notFound();
  }

  const department = departments?.items.find((item) => item.slug === doctor.departmentSlug) ?? null;
  const reviewItems = reviews?.items ?? [];

  const facts = [
    { icon: Stethoscope, label: "Specialty", value: doctor.specialty },
    { icon: Briefcase, label: "Experience", value: `${doctor.experienceYears} years` },
    { icon: MapPin, label: "Location", value: `${doctor.area}, ${doctor.city}` },
    { icon: GraduationCap, label: "Qualifications", value: doctor.qualifications.join(", ") },
    { icon: Languages, label: "Languages", value: doctor.languages.join(", ") },
    ...(doctor.clinicName
      ? [{ icon: Building2, label: "Clinic affiliation", value: doctor.clinicName }]
      : []),
  ];

  const defaultMode = doctor.modes.includes("ONLINE") ? "ONLINE" : doctor.modes[0] ?? "ONLINE";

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
                <Link
                  href="/specialists"
                  className="-mx-2 inline-flex min-h-11 items-center px-2 underline-offset-4 hover:text-foreground hover:underline sm:mx-0 sm:min-h-0 sm:px-0"
                >
                  Specialists
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-medium text-foreground">{doctor.name}</li>
            </ol>
          </nav>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <Avatar name={doctor.name} size="lg" className="size-20 text-2xl" />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{doctor.name}</h1>
                {doctor.isDemoProfile ? (
                  <DemoProfileBadge />
                ) : (
                  <VerificationBadge
                    verified={
                      doctor.verificationStatus === "VERIFIED" &&
                      doctor.verifiedBadgeVisible !== false
                    }
                  />
                )}
              </div>

              <p className="mt-1.5 text-base text-muted-foreground">{doctor.headline}</p>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                {doctor.ratingCount > 0 ? (
                  <StarRating value={doctor.ratingAvg} count={doctor.ratingCount} size="md" />
                ) : (
                  <span className="text-sm text-muted-foreground">No patient reviews yet</span>
                )}
                <ModeBadges modes={doctor.modes} />
                {department ? (
                  <Link
                    href={{ pathname: "/specialists", query: { department: department.slug } }}
                    className="inline-flex min-h-11 items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:min-h-0"
                  >
                    <Badge tone="primary">{department.name}</Badge>
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </Container>
      </div>

      <Container className="grid grid-cols-1 gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_20rem] sm:py-14">
        {doctor.isDemoProfile ? (
          <div
            role="note"
            aria-label="Demo profile notice"
            className="flex items-start gap-3 rounded-lg border border-warning-500/30 bg-warning-50 p-4 text-sm leading-relaxed text-warning-800 dark:bg-warning-700/10 dark:text-warning-100 lg:col-span-2"
          >
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Demonstration profile — not a real practitioner</p>
              <p className="mt-0.5">
                This fictional profile is shown to demonstrate the CareSync discovery and booking
                experience. It is not a licensed medical practitioner, and no real clinical records
                or prescriptions are created for it. Demo booking and payment are disabled if live
                payments are configured.
              </p>
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-8">
          <section>
            <h2 className="text-xl font-semibold tracking-tight">About {doctor.name}</h2>
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-muted-foreground">
              {doctor.bio}
            </p>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Consultations are available in{" "}
              {doctor.modes.map((mode) => (mode === "ONLINE" ? "online video" : "person")).join(" and ")}
              {doctor.clinicName ? ` at ${doctor.clinicName}` : ""} in {doctor.area}, {doctor.city}.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold tracking-tight">Profile details</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-lg border border-border bg-surface p-4">
                  <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    <Icon className="size-3.5 text-primary-600" aria-hidden="true" />
                    {label}
                  </dt>
                  <dd className="mt-2 text-sm leading-relaxed">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {department && department.conditions.length > 0 ? (
            <section>
              <h2 className="text-xl font-semibold tracking-tight">
                Commonly treated in {department.name}
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {department.conditions.map((condition) => (
                  <li key={condition}>
                    <Badge tone="neutral">{condition}</Badge>
                  </li>
                ))}
              </ul>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                This list describes the conditions most often seen by practitioners in this department. It is
                not a diagnosis and does not replace an in-person assessment.
              </p>
            </section>
          ) : null}

          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold tracking-tight">Patient reviews</h2>
              {reviewItems.length > 0 ? (
                <span className="text-sm text-muted-foreground">
                  {reviewItems.length} {reviewItems.length === 1 ? "review" : "reviews"}
                </span>
              ) : null}
            </div>

            {reviewItems.length === 0 ? (
              <p className="mt-3 rounded-lg border border-dashed border-border-strong bg-surface-muted p-5 text-sm text-muted-foreground">
                No patient reviews have been submitted for {doctor.name} yet. Reviews can only be left after
                a completed consultation.
              </p>
            ) : (
              <ul className="mt-4 flex flex-col gap-4">
                {reviewItems.map((review) => (
                  <li key={review._id} className="rounded-lg border border-border bg-surface p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StarRating value={review.rating} />
                      <span className="text-xs text-muted-foreground">
                        {new Date(review.createdAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">{review.comment}</p>
                    <p className="mt-2 text-xs text-muted-foreground">— {review.patientName}</p>
                    {review.doctorReply ? (
                      <p className="mt-3 rounded-md bg-surface-muted p-3 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">Reply from {doctor.name}: </span>
                        {review.doctorReply}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Book a consultation</CardTitle>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarClock className="size-4 text-primary-600" aria-hidden="true" />
                Live availability
              </p>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">Consultation fee</span>
                <span className="text-xl font-semibold tracking-tight">
                  {formatFee(doctor.consultationFee)}
                </span>
              </div>

              {doctor.isDemoProfile ? (
                <p className="rounded-md border border-warning-500/25 bg-warning-50/60 p-3 text-xs leading-relaxed text-warning-800 dark:bg-warning-700/10 dark:text-warning-100">
                  Demo profile: use this booking flow for demonstration only. No real clinical
                  care, records or prescriptions are created.
                </p>
              ) : null}

              <div id="booking" className="scroll-mt-24 border-t border-border pt-4">
                <BookingPanelWithAuth
                  doctorId={doctor._id}
                  doctorName={doctor.name}
                  defaultMode={defaultMode}
                />
              </div>

              <SaveSpecialistButton doctorId={doctor._id} />

              <p className="text-xs leading-relaxed text-muted-foreground">
                Pay the consultation fee securely by card through Stripe Checkout after requesting your slot. The practitioner still confirms the appointment.
              </p>
            </CardContent>
          </Card>

          <div className="mt-4 rounded-lg border border-border bg-surface-muted p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">Practice</p>
            <p className="mt-2 text-sm font-medium">{doctor.clinicName || "Independent practice"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {doctor.area}, {doctor.city}
            </p>
          </div>
        </aside>
      </Container>
    </>
  );
}
