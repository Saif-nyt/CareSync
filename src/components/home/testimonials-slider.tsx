"use client";

import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import type { PublicTestimonial } from "@/lib/api";
import { cn } from "@/lib/utils";

function formatReviewDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={cn(
            "size-4",
            value <= rating ? "fill-warning-500 text-warning-500" : "text-ink-300 dark:text-ink-600",
          )}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

/**
 * Patient feedback slider driven solely by approved reviews from genuine
 * verified practitioners. Never invents testimonials: with no reviews it shows
 * an honest empty state. Supports buttons, dots and Left/Right arrow keys.
 */
export function TestimonialsSlider({ items }: { items: PublicTestimonial[] }) {
  const [index, setIndex] = useState(0);
  const count = items.length;

  if (count === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border-strong bg-surface p-8 text-center">
        <Quote className="mx-auto size-6 text-ink-400" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold">Patient stories are on the way</p>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          Reviews are published here only after a completed consultation and approval by our team.
          New feedback will appear automatically.
        </p>
      </div>
    );
  }

  const go = (next: number) => setIndex(((next % count) + count) % count);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Patient testimonials"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          go(index - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          go(index + 1);
        }
      }}
      className="rounded-xl border border-border bg-surface p-5 shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary-700 dark:text-primary-300">
          Patient feedback
        </p>
        <span className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
          {index + 1} of {count}
        </span>
      </div>

      <div className="overflow-hidden" aria-live="polite">
        <div
          className="flex transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {items.map((item, itemIndex) => (
            <figure
              key={item.id}
              className="w-full shrink-0 pr-1"
              aria-hidden={itemIndex !== index}
              aria-label={`${itemIndex + 1} of ${count}`}
            >
              <Quote className="mt-4 size-5 text-primary-500" aria-hidden="true" />
              <blockquote className="mt-2 text-base leading-relaxed text-foreground sm:text-lg">
                “{item.comment}”
              </blockquote>
              <figcaption className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{item.patientDisplayName}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Consultation with{" "}
                    {item.doctorId ? (
                      <Link
                        href={`/specialists/${item.doctorId}`}
                        className="font-medium text-primary-700 underline-offset-4 hover:underline dark:text-primary-300"
                      >
                        {item.doctorName}
                      </Link>
                    ) : (
                      item.doctorName
                    )}{" "}
                    · {item.doctorSpecialty}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-1 sm:items-end">
                  <Stars rating={item.rating} />
                  <span className="text-xs text-muted-foreground">
                    {formatReviewDate(item.createdAt)}
                  </span>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {items.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              onClick={() => go(itemIndex)}
              aria-label={`Show testimonial ${itemIndex + 1} of ${count}`}
              aria-current={itemIndex === index ? "true" : undefined}
              className={cn(
                "h-2 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
                itemIndex === index
                  ? "w-6 bg-primary-600"
                  : "w-2 bg-ink-300 hover:bg-ink-400 dark:bg-ink-600",
              )}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={count <= 1}
            aria-label="Previous testimonial"
            className="grid size-11 place-items-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-40 xl:size-9"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={count <= 1}
            aria-label="Next testimonial"
            className="grid size-11 place-items-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-40 xl:size-9"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
