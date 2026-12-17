import { createElement } from "react";
import { Baby, Bone, Brain, HeartPulse, Sparkles, Stethoscope } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Resolves the icon names stored in the placeholder data into components.
 *
 * Keeping icons out of `src/data` means the dataset stays plain JSON and can be
 * swapped for an API response without dragging React components along.
 */
const iconRegistry: Record<string, LucideIcon> = {
  HeartPulse,
  Brain,
  Baby,
  Sparkles,
  Bone,
  Stethoscope,
};

export function getDepartmentIcon(name: string): LucideIcon {
  return iconRegistry[name] ?? Stethoscope;
}

/** Renders the icon stored on a department record safely from either server or client code. */
export function DepartmentIcon({ name, className }: { name: string; className?: string }) {
  return createElement(iconRegistry[name] ?? Stethoscope, {
    className,
    "aria-hidden": true,
  });
}
