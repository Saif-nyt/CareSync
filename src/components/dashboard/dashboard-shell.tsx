"use client";

import { ArrowLeft, ChevronDown, Loader2, Menu as MenuIcon, ShieldAlert, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ACCOUNT_NAV,
  CLINIC_NAV,
  type DashboardNavItem,
} from "@/components/dashboard/dashboard-nav";
import { authClient } from "@/lib/auth-client";
import { ROLE_HOME, ROLE_LABELS, VERIFICATION_COPY, type Role } from "@/lib/roles";
import { useAuth } from "@/lib/session";
import { cn } from "@/lib/utils";

type Workspace = "patient" | "operator" | "admin" | "account";

const WORKSPACE_ROLE: Record<Exclude<Workspace, "account">, Role> = {
  patient: "USER",
  operator: "OPERATOR",
  admin: "ADMIN",
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

interface DashboardShellProps {
  /** Which role's workspace this page belongs to. `account` allows any signed-in role. */
  workspace: Workspace;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  /** Fill the viewport below the site header (used by chat workspaces). */
  fillViewport?: boolean;
}

function NavList({
  items,
  pathname,
  onNavigate,
}: {
  items: DashboardNavItem[];
  pathname: string | null;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname
          ? item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`)
          : false;

        return (
          <Link
            key={item.key}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors lg:min-h-0",
              active
                ? "bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-200"
                : "text-ink-700 hover:bg-surface-muted hover:text-foreground dark:text-ink-300",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveNav({ items, onNavigate }: { items: DashboardNavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return <NavList items={items} pathname={pathname} onNavigate={onNavigate} />;
}

/**
 * Shared dashboard frame with client-side role gating.
 *
 * The API remains the authority on every action; this guard only keeps users
 * out of a workspace that is not theirs and sends signed-out visitors to the
 * sign-in page with a return path.
 *
 * On desktop (`lg+`) the workspace renders a sticky sidebar card. Below `lg`
 * the same card becomes an off-canvas drawer opened from a workspace bar,
 * with backdrop, scroll lock, focus trap and Escape/route-change dismissal.
 */
export function DashboardShell({ workspace, title, description, actions, children, fillViewport = false }: DashboardShellProps) {
  const pathname = usePathname();
  const { user, isPending, refetch } = useAuth();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const [renderedPathname, setRenderedPathname] = useState(pathname);
  const navTriggerRef = useRef<HTMLButtonElement>(null);
  const navPanelRef = useRef<HTMLDivElement>(null);
  const navCloseRef = useRef<HTMLButtonElement>(null);

  if (pathname !== renderedPathname) {
    setRenderedPathname(pathname);
    setNavOpen(false);
  }

  const requiredRole = workspace === "account" ? null : WORKSPACE_ROLE[workspace];
  const actualRole = user?.role ?? null;
  const isAllowed = !requiredRole || actualRole === requiredRole;

  useEffect(() => {
    if (isPending || user) return;

    let active = true;

    void (async () => {
      try {
        // Confirm with the API instead of trusting cached session state: the
        // session cache can lag right after sign-in, and Cache Components may
        // restore this route after a guest redirect, so a stale "missing"
        // state must never bounce an authenticated user back to sign-in.
        const session = await authClient.getSession();
        if (!active) return;

        if (session?.data?.user) {
          await refetch();
          return;
        }
      } catch {
        if (!active) return;
      }

      if (!active) return;
      const next = `${window.location.pathname}${window.location.search}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    })();

    return () => {
      active = false;
    };
  }, [isPending, user, refetch, router]);

  useEffect(() => {
    if (!navOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const panel = navPanelRef.current;
    const focusFrame = requestAnimationFrame(() => navCloseRef.current?.focus());

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setNavOpen(false);
        navTriggerRef.current?.focus();
        return;
      }

      if (event.key !== "Tab") return;

      const nodes = Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []);
      if (nodes.length === 0) {
        event.preventDefault();
        panel?.focus();
        return;
      }

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !panel?.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel?.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }

    // Growing to the desktop layout hides the drawer trigger; never leave the
    // page scroll-locked behind a drawer the user can no longer see.
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    function onViewportChange(event: MediaQueryListEvent) {
      if (event.matches) setNavOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    desktopQuery.addEventListener("change", onViewportChange);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", onKeyDown);
      desktopQuery.removeEventListener("change", onViewportChange);
      document.body.style.overflow = previousOverflow;
    };
  }, [navOpen]);

  function closeNav(returnFocus = false) {
    setNavOpen(false);
    if (returnFocus) navTriggerRef.current?.focus();
  }

  if (isPending) {
    return (
      <Container className="py-10 sm:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <Skeleton className="h-64 rounded-lg" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
          </div>
        </div>
        <span className="sr-only" role="status">
          Loading your workspace…
        </span>
      </Container>
    );
  }

  if (!user) {
    return (
      <Container className="py-14">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
          <Loader2 className="size-6 animate-spin text-primary-600" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">Checking your session…</p>
        </div>
      </Container>
    );
  }

  if (!isAllowed) {
    const ownRole = (actualRole ?? "USER") as Role;
    const ownHome = ROLE_HOME[ownRole];

    return (
      <Container className="py-14">
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border border-border bg-surface p-8 text-center shadow-card">
          <span className="grid size-12 place-items-center rounded-full bg-danger-50 text-danger-600 dark:bg-danger-700/20 dark:text-danger-300">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">This workspace is not available to your account</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              You are signed in as {ROLE_LABELS[ownRole]}. This area is restricted to{" "}
              {ROLE_LABELS[requiredRole]}. Authorization is enforced by the CareSync API as well.
            </p>
          </div>
          <Link href={ownHome.dashboardHref} className={buttonClasses({ size: "md" })}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Go to my dashboard
          </Link>
        </div>
      </Container>
    );
  }

  const role = (actualRole ?? "USER") as Role;
  const isClinic = role === "OPERATOR" && user.providerType === "CLINIC";
  const nav = isClinic ? CLINIC_NAV : ACCOUNT_NAV[role];
  const verification = user.verificationStatus ? VERIFICATION_COPY[user.verificationStatus] : null;
  const home = ROLE_HOME[role];
  const workspaceLabel = isClinic
    ? "Your clinic profile, verification and account settings."
    : home.workspaceLabel;

  return (
    <Container
      className={cn(
        fillViewport
          ? "flex h-[calc(100dvh-4rem)] min-h-[28rem] flex-col py-2 sm:py-3 lg:py-6"
          : "py-8 sm:py-10",
      )}
    >
      <div
        className={cn(
          fillViewport
            ? "flex min-h-0 flex-1 flex-col gap-3 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-8"
            : "grid grid-cols-1 gap-5 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8",
        )}
      >
        <aside className={cn("min-w-0 lg:sticky lg:top-24 lg:self-start", fillViewport && "max-lg:shrink-0")}>
          <button
            ref={navTriggerRef}
            type="button"
            onClick={() => setNavOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={navOpen}
            aria-controls="dashboard-nav-panel"
            className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-border bg-surface px-4 py-2.5 text-left shadow-card transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 lg:hidden"
          >
            <span
              className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300"
              aria-hidden="true"
            >
              <MenuIcon className="size-4.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {ROLE_LABELS[role]} workspace · Menu
              </span>
            </span>
            <ChevronDown className="size-4 shrink-0 text-ink-500" aria-hidden="true" />
          </button>

          {navOpen ? (
            <div
              aria-hidden="true"
              onClick={() => closeNav(true)}
              className="fixed inset-x-0 bottom-0 top-16 z-[35] bg-ink-950/45 backdrop-blur-[2px] lg:hidden"
            />
          ) : null}

          <div
            ref={navPanelRef}
            id="dashboard-nav-panel"
            role={navOpen ? "dialog" : undefined}
            aria-modal={navOpen ? "true" : undefined}
            aria-label={navOpen ? "Dashboard navigation" : undefined}
            tabIndex={-1}
            className={cn(
              "rounded-lg border border-border bg-surface p-4 shadow-card outline-none",
              "max-lg:fixed max-lg:bottom-0 max-lg:left-0 max-lg:top-16 max-lg:z-40 max-lg:w-[min(20rem,calc(100vw-2.5rem))] max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:rounded-none max-lg:rounded-r-lg max-lg:border-y-0 max-lg:border-l-0 max-lg:pb-[max(1rem,env(safe-area-inset-bottom))] max-lg:shadow-popover",
              !navOpen && "max-lg:hidden",
            )}
          >
            <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
              <p className="text-sm font-semibold">Dashboard menu</p>
              <button
                ref={navCloseRef}
                type="button"
                onClick={() => closeNav(true)}
                aria-label="Close dashboard menu"
                className="grid size-11 shrink-0 place-items-center rounded-md border border-border bg-surface text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <Avatar name={user.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <Badge tone={role === "ADMIN" ? "neutral" : role === "OPERATOR" ? "accent" : "primary"}>
                {ROLE_LABELS[role]}
              </Badge>
              {verification && verification.tone !== "neutral" ? (
                <Badge tone={verification.tone}>{verification.label}</Badge>
              ) : null}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{workspaceLabel}</p>

            <div className="my-4 h-px bg-border" />

            <Suspense fallback={<NavList items={nav} pathname={null} />}>
              <ActiveNav items={nav} onNavigate={() => closeNav()} />
            </Suspense>
          </div>
        </aside>

        <div className={cn("min-w-0", fillViewport && "flex min-h-0 flex-1 flex-col")}>
          <header
            className={cn(
              "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
              fillViewport && "max-lg:sr-only lg:shrink-0",
            )}
          >
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
              {description ? (
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
              ) : null}
            </div>
            {actions ? <div className="shrink-0">{actions}</div> : null}
          </header>

          <div
            className={cn(
              "mt-6",
              fillViewport && "flex min-h-0 flex-1 flex-col max-lg:mt-0 lg:mt-4",
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </Container>
  );
}
