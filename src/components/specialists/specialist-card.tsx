import { Briefcase, CalendarClock, MapPin } from "lucide-react";
import Link from "next/link";

import { StarRating } from "@/components/common/star-rating";
import { ModeBadges, VerificationBadge } from "@/components/specialists/verification-badge";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import { InteractiveCard } from "@/components/ui/card";
import type { Specialist } from "@/data/types";
import { formatFee } from "@/lib/format";

export interface SpecialistCardProps {
  specialist: Specialist;
  /** `compact` is used in the featured rail on the homepage. */
  variant?: "default" | "compact";
}

/**
 * Specialist summary card.
 *
 * The whole card is not a link: the profile link is scoped to the name so the
 * card's own action (Book) stays independently reachable by keyboard.
 */
export function SpecialistCard({ specialist, variant = "default" }: SpecialistCardProps) {
  const isCompact = variant === "compact";

  return (
    <InteractiveCard className="flex h-full flex-col">
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start gap-4">
          <Avatar name={specialist.name} size={isCompact ? "md" : "lg"} />

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold leading-snug tracking-tight">
              <Link
                href={`/specialists/${specialist.slug}`}
                className="rounded underline-offset-4 hover:text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 dark:hover:text-primary-300"
              >
                {specialist.name}
              </Link>
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">{specialist.headline}</p>

            <div className="mt-2">
              <StarRating value={specialist.rating} count={specialist.reviewCount} />
            </div>
          </div>

          <div className="shrink-0">
            <VerificationBadge verified={specialist.verified} />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Briefcase className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
            <dt className="sr-only">Experience</dt>
            <dd>{specialist.experienceYears} yrs experience</dd>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
            <dt className="sr-only">Location</dt>
            <dd className="truncate">
              {specialist.area}, {specialist.city}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-2">
          <ModeBadges modes={specialist.modes} />
          <span className="text-xs text-muted-foreground">{specialist.specialty}</span>
        </div>

        {!isCompact ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{specialist.bio}</p>
        ) : null}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border px-5 py-4">
        <div>
          <p className="text-xs text-muted-foreground">Consultation fee</p>
          <p className="text-base font-semibold tracking-tight">{formatFee(specialist.feeBdt)}</p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success-700 dark:text-success-500">
            <CalendarClock className="size-3.5" aria-hidden="true" />
            {specialist.nextAvailable}
          </span>
          <Link
            href={`/specialists/${specialist.slug}`}
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            View &amp; book
          </Link>
        </div>
      </div>
    </InteractiveCard>
  );
}
