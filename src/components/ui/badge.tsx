import type { ComponentProps } from "react";

import type { Tone } from "@/lib/roles";
import { cn } from "@/lib/utils";

export type BadgeVariant = "soft" | "solid" | "outline";

const tones: Record<Tone, { soft: string; solid: string; outline: string }> = {
  neutral: {
    soft: "bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200",
    solid: "bg-ink-800 text-white",
    outline: "border border-border-strong text-ink-700 dark:text-ink-200",
  },
  primary: {
    soft: "bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-200",
    solid: "bg-primary-600 text-white",
    outline: "border border-primary-300 text-primary-800 dark:text-primary-200",
  },
  accent: {
    soft: "bg-accent-50 text-accent-800 dark:bg-accent-900 dark:text-accent-200",
    solid: "bg-accent-600 text-white",
    outline: "border border-accent-300 text-accent-800 dark:text-accent-200",
  },
  success: {
    soft: "bg-success-50 text-success-700 dark:bg-success-700/20 dark:text-success-100",
    solid: "bg-success-600 text-white",
    outline: "border border-success-500 text-success-700 dark:text-success-100",
  },
  warning: {
    soft: "bg-warning-50 text-warning-700 dark:bg-warning-700/20 dark:text-warning-100",
    solid: "bg-warning-600 text-white",
    outline: "border border-warning-500 text-warning-700 dark:text-warning-100",
  },
  danger: {
    soft: "bg-danger-50 text-danger-700 dark:bg-danger-700/20 dark:text-danger-100",
    solid: "bg-danger-600 text-white",
    outline: "border border-danger-500 text-danger-700 dark:text-danger-100",
  },
  info: {
    soft: "bg-info-50 text-info-700 dark:bg-info-700/20 dark:text-info-100",
    solid: "bg-info-600 text-white",
    outline: "border border-info-500 text-info-700 dark:text-info-100",
  },
};

export interface BadgeProps extends ComponentProps<"span"> {
  tone?: Tone;
  variant?: BadgeVariant;
}

export function Badge({ tone = "neutral", variant = "soft", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium leading-none",
        tones[tone][variant],
        className,
      )}
      {...props}
    />
  );
}
