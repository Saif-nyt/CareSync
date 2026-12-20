import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium " +
  "transition-[background-color,color,box-shadow,transform] duration-150 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "disabled:pointer-events-none disabled:opacity-55 " +
  "active:translate-y-px motion-reduce:active:translate-y-0";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary-600 text-white shadow-sm hover:bg-primary-700 focus-visible:outline-primary-600",
  secondary:
    "bg-ink-900 text-white shadow-sm hover:bg-ink-800 focus-visible:outline-ink-900 dark:bg-ink-100 dark:text-ink-900 dark:hover:bg-white",
  outline:
    "border border-border-strong bg-surface text-foreground hover:bg-surface-muted focus-visible:outline-primary-600",
  ghost: "text-ink-700 hover:bg-surface-muted hover:text-foreground focus-visible:outline-primary-600 dark:text-ink-300",
  danger: "bg-danger-600 text-white shadow-sm hover:bg-danger-700 focus-visible:outline-danger-600",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-11 rounded-md px-3.5 text-sm xl:h-9",
  md: "h-11 rounded-md px-5 text-sm",
  lg: "h-12 rounded-lg px-6 text-base",
  icon: "size-11 rounded-md xl:size-10",
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

/**
 * Shared button styling.
 *
 * Exported separately so a `next/link` can render a button-styled anchor
 * without a `Slot`/`asChild` dependency.
 */
export function buttonClasses({ variant = "primary", size = "md", className }: ButtonStyleOptions = {}): string {
  return cn(base, variants[variant], sizes[size], className);
}

export interface ButtonProps extends ComponentProps<"button">, ButtonStyleOptions {}

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...props} />;
}
