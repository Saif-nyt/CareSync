import { cn } from "@/lib/utils";

/**
 * Initials avatar.
 *
 * Real photography will come from the ImgBB upload flow once profile
 * management lands; until then initials keep the UI honest (no broken image
 * placeholders) and avoid a remote image dependency.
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
}

const sizeStyles = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-lg",
} as const;

export function Avatar({ name, className, size = "md" }: AvatarProps) {
  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full bg-primary-100 font-semibold text-primary-800 ring-1 ring-primary-200/70",
        "dark:bg-primary-950 dark:text-primary-200 dark:ring-primary-800",
        sizeStyles[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
