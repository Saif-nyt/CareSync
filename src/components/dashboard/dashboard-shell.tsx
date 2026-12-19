"use client";

import { ArrowLeft, Loader2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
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

interface DashboardShellProps {
  /** Which role's workspace this page belongs to. `account` allows any signed-in role. */
  workspace: Workspace;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

function NavList({ items, pathname }: { items: DashboardNavItem[]; pathname: string | null }) {
  return (
    <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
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
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors lg:shrink",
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

function ActiveNav({ items }: { items: DashboardNavItem[] }) {
  const pathname = usePathname();
  return <NavList items={items} pathname={pathname} />;
}

/**
 * Shared dashboard frame with client-side role gating.
 *
 * The API remains the authority on every action; this guard only keeps users
 * out of a workspace that is not theirs and sends signed-out visitors to the
 * sign-in page with a return path.
 */
export function DashboardShell({ workspace, title, description, actions, children }: DashboardShellProps) {
  const { user, isPending, refetch } = useAuth();
  const router = useRouter();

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

  if (isPending) {
    return (
      <Container className="py-10 sm:py-14">
        <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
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
    <Container className="py-8 sm:py-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border border-border bg-surface p-4 shadow-card">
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
              <ActiveNav items={nav} />
            </Suspense>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
              {description ? (
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
              ) : null}
            </div>
            {actions ? <div className="shrink-0">{actions}</div> : null}
          </header>

          <div className="mt-6">{children}</div>
        </div>
      </div>
    </Container>
  );
}
