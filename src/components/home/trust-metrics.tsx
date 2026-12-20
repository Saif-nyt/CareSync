import { CalendarCheck, ShieldCheck, Stethoscope, Star } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { TestimonialsSlider } from "@/components/home/testimonials-slider";
import { Container, Section, SectionHeading } from "@/components/ui/container";
import type { PublicTrustOverview } from "@/lib/api";
import { serverGet } from "@/lib/server-api";

/**
 * Trust metrics and patient feedback.
 *
 * Every number and testimonial comes from genuine MongoDB records via
 * `GET /api/public/trust` — fixtures, demo profiles, cancelled appointments
 * and unapproved reviews are excluded server-side. Nothing here is hardcoded;
 * zero-data states are shown honestly.
 */
export async function TrustSection() {
  const overview = await serverGet<PublicTrustOverview>("/api/public/trust");
  const metrics = overview?.metrics ?? null;
  const testimonials = overview?.testimonials ?? [];

  const formatCount = (value: number | undefined) =>
    typeof value === "number" ? value.toLocaleString("en-US") : "—";

  const stats: Array<{ icon: LucideIcon; value: string; label: string; detail: string }> = [
    {
      icon: CalendarCheck,
      value: formatCount(metrics?.completedConsultations),
      label: "Completed consultations",
      detail: "Finished visits with verified specialists",
    },
    {
      icon: ShieldCheck,
      value: formatCount(metrics?.verifiedSpecialists),
      label: "Verified specialists",
      detail: "Credential-reviewed, active practitioners",
    },
    {
      icon: Stethoscope,
      value: formatCount(metrics?.departments),
      label: "Departments",
      detail: "Specialties available to book",
    },
    {
      icon: Star,
      value:
        metrics && metrics.ratingCount > 0 ? `${metrics.averageRating.toFixed(1)} / 5` : "Not yet rated",
      label: "Average patient rating",
      detail:
        metrics && metrics.ratingCount > 0
          ? `From ${metrics.ratingCount.toLocaleString("en-US")} approved review${metrics.ratingCount === 1 ? "" : "s"}`
          : "Appears after approved patient reviews",
    },
  ];

  return (
    <Section id="trust" className="border-y border-border bg-surface-muted">
      <Container>
        <SectionHeading
          eyebrow="Trust &amp; feedback"
          title="Measured from real consultations, not marketing copy"
          description="Live platform figures and reviews from patients who completed a consultation with a verified specialist."
          align="center"
        />

        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map(({ icon: Icon, value, label, detail }) => (
            <li key={label} className="rounded-lg border border-border bg-surface p-5 shadow-card">
              <span className="grid size-10 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
              <p className="mt-1 text-sm font-medium">{label}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p>
            </li>
          ))}
        </ul>

        <div className="mx-auto mt-10 max-w-3xl">
          {overview === null ? (
            <div className="rounded-lg border border-dashed border-border-strong bg-surface p-8 text-center">
              <p className="text-sm font-medium">Patient feedback is temporarily unavailable</p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Reviews and metrics will appear here as soon as the CareSync API responds.
              </p>
            </div>
          ) : (
            <TestimonialsSlider items={testimonials} />
          )}
        </div>
      </Container>
    </Section>
  );
}
