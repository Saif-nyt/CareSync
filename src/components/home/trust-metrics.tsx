import { Clock, Info, ShieldCheck, Star, Video } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Container, Section, SectionHeading } from "@/components/ui/container";
import { testimonials, trustMetrics, trustMetricsAreIllustrative } from "@/data/testimonials";
import { StarRating } from "@/components/common/star-rating";

const metricIcons: Record<string, LucideIcon> = { Video, Star, ShieldCheck, Clock };

/**
 * Trust metrics and patient feedback.
 *
 * `BR-41` requires that platform statistics are either measured or clearly
 * labelled as illustrative. Until booking data exists they are labelled — no
 * figure on this page is presented as measured.
 */
export function TrustSection() {
  return (
    <Section id="testimonials" className="border-y border-border bg-surface-muted">
      <Container>
        <SectionHeading
          eyebrow="Trust &amp; feedback"
          title="Care patients can verify before they commit"
          description="Verification is the product, not a badge. Every listed practitioner has had their licence and qualifications reviewed."
          align="center"
        />

        <dl className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {trustMetrics.map((metric) => {
            const Icon = metricIcons[metric.icon] ?? Star;

            return (
              <div
                key={metric.label}
                className="rounded-lg border border-border bg-surface p-5 shadow-card"
              >
                <span className="grid size-10 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <dd className="mt-4 text-3xl font-semibold tracking-tight">{metric.value}</dd>
                <dt className="mt-1 text-sm font-medium">{metric.label}</dt>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{metric.hint}</p>
              </div>
            );
          })}
        </dl>

        {trustMetricsAreIllustrative ? (
          <p className="mt-5 flex items-start justify-center gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              These figures are illustrative while CareSync is in preview. Live platform metrics will replace
              them once booking data exists — no figure here is presented as a measured statistic.
            </span>
          </p>
        ) : null}

        <div className="mt-12">
          <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            What patients say
          </h3>

          <ul className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.slice(0, 3).map((testimonial) => (
              <li key={testimonial.id}>
                <figure className="flex h-full flex-col rounded-lg border border-border bg-surface p-5 shadow-card">
                  <StarRating value={testimonial.rating} />
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-foreground">
                    “{testimonial.quote}”
                  </blockquote>
                  <figcaption className="mt-5 border-t border-border pt-4">
                    <span className="block text-sm font-semibold">{testimonial.authorName}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {testimonial.authorContext}
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}
