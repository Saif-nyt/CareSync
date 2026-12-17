import type { LucideIcon } from "lucide-react";

import type { Tone } from "@/lib/roles";
import { cn } from "@/lib/utils";

const iconTones: Record<Tone, string> = {
  neutral: "bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200",
  primary: "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300",
  accent: "bg-accent-50 text-accent-700 dark:bg-accent-900 dark:text-accent-200",
  success: "bg-success-50 text-success-700 dark:bg-success-700/20 dark:text-success-200",
  warning: "bg-warning-50 text-warning-700 dark:bg-warning-700/20 dark:text-warning-200",
  danger: "bg-danger-50 text-danger-700 dark:bg-danger-700/20 dark:text-danger-200",
  info: "bg-info-50 text-info-700 dark:bg-info-700/20 dark:text-info-200",
};

export interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: Tone;
  className?: string;
}

/** Compact KPI tile used across the three dashboards. */
export function StatCard({ icon: Icon, label, value, hint, tone = "primary", className }: StatCardProps) {
  return (
    <div className={cn("rounded-lg border border-border bg-surface p-5 shadow-card", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-md", iconTones[tone])}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
