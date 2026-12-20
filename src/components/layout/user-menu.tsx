"use client";

import { ChevronDown, LogOut, Settings } from "lucide-react";
import Link from "next/link";

import { getRoleShortcuts } from "@/components/layout/role-shortcuts";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Menu, type MenuItem } from "@/components/ui/menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useSignOut } from "@/hooks/use-sign-out";
import { ROLE_LABELS, VERIFICATION_COPY } from "@/lib/roles";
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
        <Link
          href="/login"
          className={buttonClasses({ variant: "ghost", size: "md", className: "hidden px-4 sm:inline-flex" })}
        >
          Sign in
        </Link>
        {/* Hidden on the narrowest screens: the guest CTA plus the logo does not
            fit beside the menu button, and the mobile panel already offers both
            actions. */}
        <Link
          href="/register"
          className={buttonClasses({ variant: "primary", size: "md", className: "hidden px-4 sm:inline-flex" })}
        >
          Create account
        </Link>
      </div>
    );
  }

  const role = user.role ?? "USER";
  const verification = user.verificationStatus ? VERIFICATION_COPY[user.verificationStatus] : null;

  // Role-specific shortcuts from the trusted session role (never client-supplied).
  const shortcutItems: MenuItem[] = getRoleShortcuts(role, user.providerType).map((shortcut) => ({
    key: shortcut.key,
    label: shortcut.label,
    icon: shortcut.icon,
    href: shortcut.href,
  }));

  const items: MenuItem[] = [
    ...shortcutItems,
    {
      key: "profile",
      label: "Profile Settings",
      icon: Settings,
      href: "/dashboard/settings",
      separatorBefore: true,
    },
    {
      key: "sign-out",
      label: isSigningOut ? "Signing out…" : "Sign Out",
      icon: LogOut,
      tone: "danger",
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
          <Avatar name={user.name} src={user.image} />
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
          Your role and access are enforced by the CareSync API on every request.
        </p>
      }
      trigger={
        <span className="flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-surface-muted">
          <Avatar name={user.name} src={user.image} size="sm" />
          <span className="hidden min-w-0 flex-col items-start lg:flex">
            <span className="max-w-[9rem] truncate text-sm font-medium leading-tight xl:max-w-[13rem]">
              {user.name}
            </span>
            <span className="text-xs leading-tight text-muted-foreground">{ROLE_LABELS[role]}</span>
          </span>
          <ChevronDown className="hidden size-4 text-ink-500 sm:block" aria-hidden="true" />
        </span>
      }
      triggerClassName="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
    />
  );
}
