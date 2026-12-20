import { BookmarkX, Briefcase, CalendarClock, MapPin } from "lucide-react";
import Link from "next/link";

import { StarRating } from "@/components/common/star-rating";
import {
  DemoProfileBadge,
  ModeBadges,
  VerificationBadge,
} from "@/components/specialists/verification-badge";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonClasses } from "@/components/ui/button";
import { InteractiveCard } from "@/components/ui/card";
import type { DoctorSummary } from "@/lib/api";
import { formatFee } from "@/lib/format";

export interface SpecialistCardProps {
  specialist: DoctorSummary;
  variant?: "default" | "compact";
  /** Optional in-card remove action (used by Saved specialists). */
  onRemove?: () => void;
  isRemoving?: boolean;
}

/**
 * Specialist summary card, fed by `GET /api/doctors/search`.
 *
 * The name is the only link target so the card's action stays independently
 * reachable by keyboard.
 */
export function SpecialistCard({
  specialist,
  variant = "default",
  onRemove,
  isRemoving = false,
}: SpecialistCardProps) {
  const isCompact = variant === "compact";

  return (
    <InteractiveCard className="flex h-full w-full min-w-0 flex-col">
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
          <Avatar name={specialist.name} size={isCompact ? "md" : "lg"} />

          <div className="min-w-0 flex-1 basis-40">
            <h3 className="text-base font-semibold leading-snug tracking-tight">
              <Link
                href={`/specialists/${specialist._id}`}
                className="-my-3 inline-block min-w-11 rounded py-3 underline-offset-4 hover:text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:my-0 sm:py-0 dark:hover:text-primary-300"
              >
                {specialist.name}
              </Link>
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">{specialist.headline}</p>

            <div className="mt-2">
              {specialist.ratingCount > 0 ? (
                <StarRating value={specialist.ratingAvg} count={specialist.ratingCount} />
              ) : (
                <span className="text-xs text-muted-foreground">No patient reviews yet</span>
              )}
            </div>
          </div>

          <div className="ml-auto shrink-0">
            {specialist.isDemoProfile ? (
              <DemoProfileBadge />
            ) : (
              <VerificationBadge
                verified={
                  specialist.verificationStatus === "VERIFIED" &&
                  specialist.verifiedBadgeVisible !== false
                }
              />
            )}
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
              {specialist.area || specialist.city}, {specialist.city}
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

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Consultation fee</p>
          <p className="text-base font-semibold tracking-tight">{formatFee(specialist.consultationFee)}</p>
        </div>

        <div className="flex min-w-0 flex-col items-end gap-1.5">
          {specialist.ratingCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success-700 dark:text-success-500">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              {specialist.ratingCount}{" "}
              {specialist.ratingCount === 1 ? "review" : "reviews"}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Newly listed</span>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {onRemove ? (
              <Button
                variant="outline"
                size="sm"
                disabled={isRemoving}
                onClick={onRemove}
                aria-label={`Remove ${specialist.name} from saved specialists`}
              >
                <BookmarkX className="size-4" aria-hidden="true" />
                {isRemoving ? "Removing…" : "Remove"}
              </Button>
            ) : null}
            <Link
              href={`/specialists/${specialist._id}`}
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              View &amp; book
            </Link>
          </div>
        </div>
      </div>
    </InteractiveCard>
  );
}