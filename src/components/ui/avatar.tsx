"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Avatar with initials fallback.
 *
 * When a safe profile image URL is available (set at registration or uploaded
 * through ImgBB in Profile settings) it is shown; a broken or blocked image
 * falls back to initials instead of a broken-image placeholder.
 */

function initials(name: string): string {
  const cleaned = name.replace(/^(Dr\.?|Prof\.?|Mr\.?|Ms\.?|Mrs\.?)\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface AvatarProps {
  name: string;
  className?: string;
  /** Rendered at the given size classes; defaults to 40px. */
  size?: "sm" | "md" | "lg";
  /** Optional profile image URL (validated http/https URL from the session). */
  src?: string | null;
}

const sizeStyles = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-lg",
} as const;

export function Avatar({ name, className, size = "md", src }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary-100 font-semibold text-primary-800 ring-1 ring-primary-200/70",
        "dark:bg-primary-950 dark:text-primary-200 dark:ring-primary-800",
        sizeStyles[size],
        className,
      )}
      aria-hidden="true"
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary user-supplied https image hosts are not enumerable for next/image
        <img
          src={src as string}
          alt=""
          className="size-full object-cover"
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
