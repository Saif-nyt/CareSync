"use client";

import { ArrowRight, LogOut, Menu as MenuIcon, MessageCircle, Settings, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import { getRoleShortcuts } from "@/components/layout/role-shortcuts";
import { useComingSoon, useSignOut } from "@/hooks/use-sign-out";
import { primaryNav } from "@/data/site";
import { ROLE_LABELS, VERIFICATION_COPY } from "@/lib/roles";
import { useAuth } from "@/lib/session";
import { cn } from "@/lib/utils";

/**
 * Mobile navigation panel.
 *
 * Closes itself whenever the route changes — required because Cache Components
 * keeps the previous route mounted (React `<Activity>`), so panel state would
 * otherwise survive a navigation and reappear on the way back.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user, isPending } = useAuth();
  const { signOut, isPending: isSigningOut } = useSignOut();
  const comingSoon = useComingSoon();

  // Close the panel when the route changes. Cache Components keeps the previous
  // route mounted (React `<Activity>`), so panel state would otherwise survive a
  // navigation and reappear on the way back. Adjusting state during render is
  // React's recommended pattern for resetting derived state.
  const [renderedPathname, setRenderedPathname] = useState(pathname);

  if (pathname !== renderedPathname) {
    setRenderedPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const role = user?.role ?? "USER";
  const verification = user?.verificationStatus ? VERIFICATION_COPY[user.verificationStatus] : null;

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        className="grid size-10 place-items-center rounded-md border border-border bg-surface text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        {open ? <X className="size-5" aria-hidden="true" /> : <MenuIcon className="size-5" aria-hidden="true" />}
      </button>

      {open ? (
        <div
          id="mobile-nav-panel"
          className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-surface p-4 shadow-popover animate-scale-in"
        >
          <nav aria-label="Primary" className="flex flex-col gap-0.5">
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
                    className="flex items-center justify-between rounded-md px-3 py-3 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted"
                  >
                    {link.label}
                    <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wide text-ink-600 dark:bg-ink-800 dark:text-ink-300">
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
                    onClick={() => setOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "mt-1.5 flex min-h-12 items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-semibold shadow-sm",
                      "transition-[background-color,border-color,color] duration-150",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
                      "active:bg-primary-100 dark:active:bg-primary-900",
                      isActive
                        ? "border-primary-600 bg-primary-600 text-white hover:border-primary-700 hover:bg-primary-700"
                        : "border-primary-200 bg-primary-50/80 text-primary-900 hover:border-primary-300 hover:bg-primary-50 dark:border-primary-800 dark:bg-primary-950/60 dark:text-primary-100 dark:hover:border-primary-700 dark:hover:bg-primary-950",
                    )}
                  >
                    <span
                      className={cn(
                        "relative grid size-9 shrink-0 place-items-center rounded-full",
                        isActive ? "bg-white/15 text-white" : "bg-primary-600 text-white",
                      )}
                      aria-hidden="true"
                    >
                      <MessageCircle className="size-4" />
                      <Sparkles className="absolute -right-0.5 -top-0.5 size-2.5 text-accent-200" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{link.label}</span>
                    <ArrowRight
                      className={cn("size-4 shrink-0", isActive ? "text-white/80" : "text-primary-600 dark:text-primary-300")}
                      aria-hidden="true"
                    />
                  </Link>
                );
              }

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
                    isActive
                      ? "bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-200"
                      : "text-foreground hover:bg-surface-muted",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="my-3 h-px bg-border" />

          {isPending ? (
            <div className="px-3 py-2 text-sm text-muted-foreground">Checking your session…</div>
          ) : user ? (
            <div className="flex flex-col gap-3 px-3 py-2">
              <div className="flex items-center gap-3">
                <Avatar name={user.name} src={user.image} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Badge tone={role === "ADMIN" ? "neutral" : role === "OPERATOR" ? "accent" : "primary"}>
                  {ROLE_LABELS[role]}
                </Badge>
                {verification && verification.tone !== "neutral" ? (
                  <Badge tone={verification.tone}>{verification.label}</Badge>
                ) : null}
              </div>

              <nav aria-label="Account shortcuts" className="flex flex-col gap-0.5">
                {getRoleShortcuts(role, user.providerType).map((shortcut) => (
                  <Link
                    key={shortcut.key}
                    href={shortcut.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-md px-2 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  >
                    <shortcut.icon className="size-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                    {shortcut.label}
                  </Link>
                ))}
                <Link
                  href="/dashboard/settings"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-md px-2 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  <Settings className="size-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                  Profile Settings
                </Link>
              </nav>

              <button
                type="button"
                onClick={() => void signOut()}
                disabled={isSigningOut}
                className={cn(buttonClasses({ variant: "ghost", size: "sm" }), "w-full justify-start text-danger-700 dark:text-danger-400")}
              >
                <LogOut className="size-4" aria-hidden="true" />
                {isSigningOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 px-3 py-2">
              <Link href="/login" className={cn(buttonClasses({ variant: "outline", size: "md" }), "w-full")}>
                Sign in
              </Link>
              <Link href="/register" className={cn(buttonClasses({ variant: "primary", size: "md" }), "w-full")}>
                Create account
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
