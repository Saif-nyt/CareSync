import Link from "next/link";

import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  /** Hide the wordmark and render only the tile (compact headers). */
  compact?: boolean;
}

/**
 * CareSync brand mark.
 *
 * A gradient tile carrying an ECG trace — the two ideas the product stands on
 * (clinical care and a continuously monitored record) reduced to one glyph.
 * Solid CSS gradient rather than an SVG gradient, so the mark can be rendered
 * any number of times without duplicate element ids.
 */
export function Logo({ className, compact = false }: LogoProps) {
  return (
    <Link
      href="/"
      className={cn(
        "group inline-flex min-h-11 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-600",
        className,
      )}
      aria-label="CareSync — home"
    >
      <span
        className={cn(
          "grid size-9 place-items-center rounded-[10px] bg-gradient-to-br from-primary-500 via-primary-600 to-primary-800",
          "shadow-[0_6px_16px_-6px_rgb(10_135_133/0.6)] transition-transform duration-200 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100",
        )}
      >
        <svg viewBox="0 0 24 24" className="size-5 text-white" aria-hidden="true" focusable="false">
          <path
            d="M2 12.5h3.6l1.9-5.2 3.1 11 2.7-7.4 1.6 3.4h2.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M18.4 8.6h1.9l1.7-3.1v6.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.75"
          />
        </svg>
      </span>
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="text-[1.0625rem] font-semibold tracking-tight text-foreground">
            Care<span className="text-primary-700 dark:text-primary-400">Sync</span>
          </span>
          <span className="mt-0.5 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Telehealth
          </span>
        </span>
      ) : null}
    </Link>
  );
}
