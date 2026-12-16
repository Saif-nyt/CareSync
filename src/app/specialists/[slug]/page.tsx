import { Briefcase, CalendarClock, GraduationCap, Languages, MapPin, Stethoscope } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { StarRating } from "@/components/common/star-rating";
import { ModeBadges, VerificationBadge } from "@/components/specialists/verification-badge";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { getDepartmentBySlug } from "@/data/departments";
import { getSpecialistBySlug, specialists } from "@/data/specialists";
import { formatFee } from "@/lib/format";

interface SpecialistPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: SpecialistPageProps) {
  const { slug } = await params;
  const specialist = getSpecialistBySlug(slug);

  if (!specialist) return { title: "Specialist not found" };

  return {
    title: `${specialist.name} — ${specialist.headline}`,
    description: specialist.bio,
  };
}

export function generateStaticParams() {
  return specialists.map((specialist) => ({ slug: specialist.slug }));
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
 * `await params` must sit inside a Suspense boundary so the static shell can be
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
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem]">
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
  const specialist = getSpecialistBySlug(slug);

  if (!specialist) {
    notFound();
  }

  const department = getDepartmentBySlug(specialist.departmentSlug);

  const facts = [
    { icon: Stethoscope, label: "Specialty", value: specialist.specialty },
    { icon: Briefcase, label: "Experience", value: `${specialist.experienceYears} years` },
    { icon: MapPin, label: "Location", value: `${specialist.area}, ${specialist.city}` },
    { icon: GraduationCap, label: "Qualifications", value: specialist.qualifications.join(", ") },
    { icon: Languages, label: "Languages", value: specialist.languages.join(", ") },
  ];

  return (
    <>
      <div className="border-b border-border bg-surface-muted">
        <Container className="py-10 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <li>
                <Link href="/" className="underline-offset-4 hover:text-foreground hover:underline">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/specialists" className="underline-offset-4 hover:text-foreground hover:underline">
                  Specialists
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-medium text-foreground">{specialist.name}</li>
            </ol>
          </nav>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <Avatar name={specialist.name} size="lg" className="size-20 text-2xl" />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{specialist.name}</h1>
                <VerificationBadge verified={specialist.verified} />
              </div>

              <p className="mt-1.5 text-base text-muted-foreground">{specialist.headline}</p>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <StarRating value={specialist.rating} count={specialist.reviewCount} size="md" />
                <ModeBadges modes={specialist.modes} />
                {department ? (
                  <Link
                    href={{ pathname: "/specialists", query: { department: department.slug } }}
                    className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  >
                    <Badge tone="primary">{department.name}</Badge>
                  </Link>
                ) : null}
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-success-700 dark:text-success-500">
                  <CalendarClock className="size-4" aria-hidden="true" />
                  {specialist.nextAvailable}
                </span>
              </div>
            </div>
          </div>
        </Container>
      </div>

      <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_20rem] sm:py-14">
        <div className="flex flex-col gap-8">
          <section>
            <h2 className="text-xl font-semibold tracking-tight">About {specialist.name}</h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">{specialist.bio}</p>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Consultations are available in{" "}
              {specialist.modes.map((mode) => (mode === "ONLINE" ? "online video" : "person")).join(" and ")}{" "}
              at {specialist.practice}.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold tracking-tight">Profile details</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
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

          <section>
            <h2 className="text-xl font-semibold tracking-tight">
              {department ? `Commonly treated in ${department.name}` : "Commonly treated"}
            </h2>
            {department ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {department.conditions.map((condition) => (
                  <li key={condition}>
                    <Badge tone="neutral">{condition}</Badge>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              This list describes the conditions most often seen by practitioners in this department. It is
              not a diagnosis and does not replace an in-person assessment.
            </p>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Book a consultation</CardTitle>
              <p className="text-sm text-muted-foreground">
                {specialist.nextAvailable} · {specialist.modes.includes("ONLINE") ? "online" : "in person"}
              </p>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">Consultation fee</span>
                <span className="text-xl font-semibold tracking-tight">{formatFee(specialist.feeBdt)}</span>
              </div>

              <div className="flex flex-col gap-2 border-t border-border pt-4">
                <Link
                  href="/register"
                  className={buttonClasses({ size: "lg", className: "w-full" })}
                >
                  Create an account to book
                </Link>
                <Link
                  href="/login"
                  className={buttonClasses({ variant: "outline", size: "md", className: "w-full" })}
                >
                  Sign in
                </Link>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Slot selection and confirmation arrive with the appointment module. Online card payment is not
                enabled yet — fees are settled at the visit or through the clinic.
              </p>
            </CardContent>
          </Card>

          <div className="mt-4 rounded-lg border border-border bg-surface-muted p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">Practice</p>
            <p className="mt-2 text-sm font-medium">{specialist.practice}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {specialist.area}, {specialist.city}
            </p>
          </div>
        </aside>
      </Container>
    </>
  );
}
