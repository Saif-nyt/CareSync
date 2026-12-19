import {
  Activity,
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardList,
  FileClock,
  FileText,
  Inbox,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { Role } from "@/lib/roles";

export interface DashboardNavItem {
  key: string;
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const SETTINGS_ITEM: DashboardNavItem = {
  key: "settings",
  href: "/dashboard/settings",
  label: "Profile settings",
  icon: Settings,
};

export const PATIENT_NAV: DashboardNavItem[] = [
  { key: "overview", href: "/dashboard/patient", label: "Overview", icon: LayoutDashboard, exact: true },
  {
    key: "appointments",
    href: "/dashboard/patient/appointments",
    label: "Appointments",
    icon: CalendarDays,
  },
  { key: "payments", href: "/dashboard/patient/payments", label: "Payments", icon: Wallet },
  { key: "records", href: "/dashboard/patient/records", label: "Medical record", icon: FileText },
  { key: "saved", href: "/dashboard/patient/saved", label: "Saved specialists", icon: Star },
  {
    key: "assistant",
    href: "/assistant",
    label: "AI Health Assistant",
    icon: Sparkles,
  },
  SETTINGS_ITEM,
];

export const OPERATOR_NAV: DashboardNavItem[] = [
  { key: "overview", href: "/dashboard/operator", label: "Overview", icon: LayoutDashboard, exact: true },
  {
    key: "queue",
    href: "/dashboard/operator/queue",
    label: "Patient queue",
    icon: ClipboardList,
  },
  { key: "schedule", href: "/dashboard/operator/schedule", label: "Schedule", icon: CalendarDays },
  { key: "analytics", href: "/dashboard/operator/analytics", label: "Analytics", icon: BarChart3 },
  {
    key: "profile",
    href: "/dashboard/operator/profile",
    label: "Professional profile",
    icon: Stethoscope,
  },
  SETTINGS_ITEM,
];

export const ADMIN_NAV: DashboardNavItem[] = [
  { key: "overview", href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  {
    key: "verifications",
    href: "/dashboard/admin/verifications",
    label: "Verifications",
    icon: ShieldCheck,
  },
  { key: "clinics", href: "/dashboard/admin/clinics", label: "Clinics", icon: Building2 },
  { key: "users", href: "/dashboard/admin/users", label: "Users", icon: Users },
  {
    key: "appointments",
    href: "/dashboard/admin/appointments",
    label: "Appointments",
    icon: CalendarDays,
  },
  { key: "payments", href: "/dashboard/admin/payments", label: "Transactions", icon: Wallet },
  { key: "departments", href: "/dashboard/admin/departments", label: "Departments", icon: Building2 },
  { key: "analytics", href: "/dashboard/admin/analytics", label: "Analytics", icon: Activity },
  { key: "messages", href: "/dashboard/admin/messages", label: "Support inbox", icon: Inbox },
  { key: "audit", href: "/dashboard/admin/audit", label: "Audit log", icon: FileClock },
  SETTINGS_ITEM,
];

export const CLINIC_NAV: DashboardNavItem[] = [
  {
    key: "clinic",
    href: "/dashboard/operator",
    label: "Clinic profile",
    icon: Building2,
    exact: true,
  },
  SETTINGS_ITEM,
];

export const ACCOUNT_NAV: Record<Role, DashboardNavItem[]> = {
  USER: PATIENT_NAV,
  OPERATOR: OPERATOR_NAV,
  ADMIN: ADMIN_NAV,
};
