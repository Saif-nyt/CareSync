import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

export interface StarRatingProps {
  /** Rating from 0–5. */
  value: number;
  /** Number of reviews, shown beside the score. */
  count?: number;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Rating display.
 *
 * Renders the numeric score plus filled stars. The stars are decorative and
 * hidden from assistive tech — the score itself carries the meaning.
 */
export function StarRating({ value, count, size = "sm", className }: StarRatingProps) {
  const rounded = Math.round(value);
  const starSize = size === "sm" ? "size-3.5" : "size-4";

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className={cn("inline-flex items-center gap-0.5", starSize)} aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              starSize,
              star <= rounded ? "fill-warning-500 text-warning-500" : "fill-ink-200 text-ink-200 dark:fill-ink-700 dark:text-ink-700",
            )}
          />
        ))}
      </span>
      <span className="text-sm font-medium text-foreground">{value.toFixed(1)}</span>
      {typeof count === "number" ? (
        <span className="text-xs text-muted-foreground">({count.toLocaleString("en-US")})</span>
      ) : null}
      <span className="sr-only">
        Rated {value.toFixed(1)} out of 5
        {typeof count === "number"
          ? ` from ${count.toLocaleString("en-US")} review${count === 1 ? "" : "s"}`
          : ""}
      </span>
    </span>
  );
}
