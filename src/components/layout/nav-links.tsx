"use client";

import { MessageCircle, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useComingSoon } from "@/hooks/use-sign-out";
import { primaryNav } from "@/data/site";
import { cn } from "@/lib/utils";

/**
 * Desktop primary navigation.
 *
 * The AI Assistant entry is presented as a compact, branded pill with a chat
 * icon and AI sparkle accent so it stands out without crowding the other links.
 * Destinations that do not exist yet are rendered as disabled controls that
 * explain themselves rather than as links to a 404.
 */
export function NavLinks() {
  const pathname = usePathname();
  const comingSoon = useComingSoon();

  return (
    <nav aria-label="Primary" className="hidden xl:flex xl:items-center xl:gap-1">
      {primaryNav.map((link) => {
        const isAssistant = link.href === "/assistant";
        const isActive =
          link.available &&
          (isAssistant
            ? pathname === "/assistant" || pathname.startsWith("/assistant/")
            : link.href === pathname);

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

        if (isAssistant) {
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              title="Open the CareSync AI Health Assistant"
              className={cn(
                "group ml-1 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold",
                "transition-[background-color,border-color,color,box-shadow,transform] duration-150",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
                "active:translate-y-px motion-reduce:active:translate-y-0",
                isActive
                  ? "border-primary-600 bg-primary-600 text-white shadow-sm hover:bg-primary-700 hover:border-primary-700"
                  : "border-primary-200 bg-primary-50/70 text-primary-800 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-900 dark:border-primary-800 dark:bg-primary-950/50 dark:text-primary-200 dark:hover:border-primary-700 dark:hover:bg-primary-950",
              )}
            >
              <span className="relative grid shrink-0 place-items-center" aria-hidden="true">
                <MessageCircle className="size-4" />
                <Sparkles
                  className={cn(
                    "absolute -right-1.5 -top-1.5 size-2.5 transition-colors",
                    isActive ? "text-accent-100" : "text-accent-500",
                  )}
                />
              </span>
              {link.label}
            </Link>
          );
        }

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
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
