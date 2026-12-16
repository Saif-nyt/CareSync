"use client";

import { ChevronDown, LayoutDashboard, LogOut, Settings } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Menu, type MenuItem } from "@/components/ui/menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useComingSoon, useSignOut } from "@/hooks/use-sign-out";
import { ROLE_HOME, ROLE_LABELS, VERIFICATION_COPY } from "@/lib/roles";
import { useAuth } from "@/lib/session";

/**
 * Authentication-aware header controls.
 *
 * Renders a loading placeholder, the guest calls-to-action, or the account
 * menu depending on session state.
 */
export function UserMenu() {
  const { user, isPending } = useAuth();
  const { signOut: signOutNow, isPending: isSigningOut } = useSignOut();
  const comingSoon = useComingSoon();

  if (isPending) {
    return (
      <div className="flex items-center gap-2" aria-hidden="true">
        <Skeleton className="size-10 rounded-full" />
        <div className="hidden flex-col gap-1.5 lg:flex">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-2.5 w-14" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className={buttonClasses({ variant: "ghost", size: "sm" })}>
          Sign in
        </Link>
        {/* Hidden on the narrowest screens: the guest CTA plus the logo does not
            fit beside the menu button, and the mobile panel already offers both
            actions. */}
        <Link
          href="/register"
          className={buttonClasses({ variant: "primary", size: "sm", className: "hidden sm:inline-flex" })}
        >
          Create account
        </Link>
      </div>
    );
  }

  const role = user.role ?? "USER";
  const home = ROLE_HOME[role];
  const verification = user.verificationStatus ? VERIFICATION_COPY[user.verificationStatus] : null;

  const items: MenuItem[] = [
    {
      key: "dashboard",
      label: "Dashboard",
      description: home.dashboardHref,
      icon: LayoutDashboard,
      unavailable: !home.available,
      onSelect: () => comingSoon("The dashboard"),
    },
    {
      key: "workspace",
      label: home.workspaceLabel,
      icon: LayoutDashboard,
      unavailable: !home.available,
      onSelect: () => comingSoon(home.workspaceLabel),
    },
    {
      key: "profile",
      label: "Profile settings",
      icon: Settings,
      unavailable: true,
      onSelect: () => comingSoon("Profile settings"),
    },
    {
      key: "sign-out",
      label: isSigningOut ? "Signing out…" : "Sign out",
      icon: LogOut,
      tone: "danger",
      separatorBefore: true,
      onSelect: () => {
        void signOutNow();
      },
    },
  ];

  return (
    <Menu
      label="Account menu"
      items={items}
      header={
        <div className="flex items-start gap-3">
          <Avatar name={user.name} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge tone={role === "ADMIN" ? "neutral" : role === "OPERATOR" ? "accent" : "primary"}>
                {ROLE_LABELS[role]}
              </Badge>
              {verification && verification.tone !== "neutral" ? (
                <Badge tone={verification.tone}>{verification.label}</Badge>
              ) : null}
            </div>
          </div>
        </div>
      }
      footer={
        <p className="text-xs leading-relaxed text-muted-foreground">
          Dashboards are built in the next phase. Your role is already enforced by the API.
        </p>
      }
      trigger={
        <span className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-surface-muted">
          <Avatar name={user.name} size="sm" />
          <span className="hidden min-w-0 flex-col items-start lg:flex">
            <span className="max-w-[9rem] truncate text-sm font-medium leading-tight">{user.name}</span>
            <span className="text-xs leading-tight text-muted-foreground">{ROLE_LABELS[role]}</span>
          </span>
          <ChevronDown className="size-4 text-ink-500" aria-hidden="true" />
        </span>
      }
      triggerClassName="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
    />
  );
}
