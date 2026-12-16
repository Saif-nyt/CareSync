"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useComingSoon } from "@/hooks/use-sign-out";
import { primaryNav } from "@/data/site";
import { cn } from "@/lib/utils";

/**
 * Desktop primary navigation.
 *
 * Destinations that do not exist yet are rendered as disabled controls that
 * explain themselves rather than as links to a 404.
 */
export function NavLinks() {
  const pathname = usePathname();
  const comingSoon = useComingSoon();

  return (
    <nav aria-label="Primary" className="hidden lg:flex lg:items-center lg:gap-1">
      {primaryNav.map((link) => {
        const isActive = link.available && link.href === pathname;

        if (!link.available) {
          return (
            <button
              key={link.href}
              type="button"
              aria-disabled="true"
              onClick={() => comingSoon(link.label)}
              className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted"
            >
              {link.label}
              <span className="rounded-full bg-ink-100 px-1.5 py-0.5 text-[0.5625rem] font-semibold uppercase tracking-wide text-ink-600 dark:bg-ink-800 dark:text-ink-300">
                Soon
              </span>
            </button>
          );
        }

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-200"
                : "text-ink-700 hover:bg-surface-muted hover:text-foreground dark:text-ink-300",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
