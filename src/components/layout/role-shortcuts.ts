import {
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  Star,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { ProviderType, Role } from "@/lib/roles";

export interface RoleShortcut {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

/**
 * Role-specific navigation shortcuts for the authenticated account menu.
 * Authorization is always enforced by the API; these only mirror each role's
 * workspace routes (the role comes from the trusted session payload, never a
 * frontend-supplied value).
 */
export function getRoleShortcuts(role: Role, providerType: ProviderType | null): RoleShortcut[] {
  if (role === "ADMIN") {
    return [
      { key: "admin-dashboard", label: "Dashboard", href: "/dashboard/admin", icon: LayoutDashboard },
      { key: "admin-users", label: "Manage Users", href: "/dashboard/admin/users", icon: Users },
      {
        key: "admin-specialists",
        label: "Manage Specialists",
        href: "/dashboard/admin/verifications",
        icon: ShieldCheck,
      },
      {
        key: "admin-appointments",
        label: "Appointments",
        href: "/dashboard/admin/appointments",
        icon: CalendarDays,
      },
      { key: "admin-payments", label: "Payments", href: "/dashboard/admin/payments", icon: Wallet },
    ];
  }

  if (role === "OPERATOR") {
    if (providerType === "CLINIC") {
      return [
        { key: "clinic-dashboard", label: "Dashboard", href: "/dashboard/operator", icon: LayoutDashboard },
        {
          key: "clinic-profile",
          label: "Clinic profile",
          href: "/dashboard/operator/profile",
          icon: ClipboardList,
        },
      ];
    }
    return [
      { key: "op-dashboard", label: "Dashboard", href: "/dashboard/operator", icon: LayoutDashboard },
      {
        key: "op-queue",
        label: "Schedule Queue",
        href: "/dashboard/operator/queue",
        icon: ClipboardList,
      },
      {
        key: "op-schedule",
        label: "Manage Availability",
        href: "/dashboard/operator/schedule",
        icon: CalendarPlus,
      },
    ];
  }

  return [
    { key: "pt-dashboard", label: "Dashboard", href: "/dashboard/patient", icon: LayoutDashboard },
    {
      key: "pt-appointments",
      label: "My Appointments",
      href: "/dashboard/patient/appointments",
      icon: CalendarRange,
    },
    {
      key: "pt-saved",
      label: "Saved Specialists",
      href: "/dashboard/patient/saved",
      icon: Star,
    },
  ];
}
