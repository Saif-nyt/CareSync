"use client";

import {
  Activity,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Inbox,
  ShieldCheck,
  Star,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DoctorDetail, PlatformAnalytics } from "@/lib/api";
import { getPlatformAnalytics, listPendingDoctors } from "@/lib/endpoints";
import { formatFee, formatRating } from "@/lib/format";
import { useAsyncData } from "@/lib/use-async-data";

interface AdminOverviewData {
  analytics: PlatformAnalytics;
  pending: DoctorDetail[];
  pendingTotal: number;
}

export function AdminOverview() {
  const { data, error, isLoading, reload } = useAsyncData<AdminOverviewData>(async () => {
    const [analytics, pending] = await Promise.all([
      getPlatformAnalytics(),
      listPendingDoctors(),
    ]);
    return {
      analytics,
      pending: pending.items.slice(0, 4),
      pendingTotal: pending.items.length,
    };
  }, "admin-overview");

  return (
    <DashboardShell
      workspace="admin"
      title="Platform overview"
      description="Verification queue, accounts, appointment activity and support volume across CareSync."
      actions={
        <Link href="/dashboard/admin/verifications" className={buttonClasses({ size: "md" })}>
          <ShieldCheck className="size-4" aria-hidden="true" />
          Review verifications
        </Link>
      }
    >
      {isLoading && !data ? (
        <LoadingPanel rows={4} />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : data ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={Users}
              label="Users"
              value={data.analytics.users}
              hint={`${data.analytics.patients} patients · ${data.analytics.operators} operators`}
              tone="primary"
            />
            <StatCard
              icon={ShieldCheck}
              label="Verified doctors"
              value={data.analytics.verifiedDoctors}
              hint={`${data.analytics.pendingDoctors} awaiting review`}
              tone="success"
            />
            <StatCard
              icon={CalendarDays}
              label="Appointments"
              value={data.analytics.appointments}
              hint={`${data.analytics.activeAppointments} active · ${data.analytics.completedAppointments} completed`}
              tone="accent"
            />
            <StatCard
              icon={Inbox}
              label="Support messages"
              value={data.analytics.contactMessages}
              hint="Tickets submitted through the contact form."
              tone="info"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={Users}
              label="Patients"
              value={data.analytics.patients}
              tone="primary"
            />
            <StatCard
              icon={Stethoscope}
              label="Operators"
              value={data.analytics.operators}
              hint={`${data.analytics.clinics} clinic record${data.analytics.clinics === 1 ? "" : "s"}`}
              tone="accent"
            />
            <StatCard
              icon={Clock}
              label="Active appointments"
              value={data.analytics.activeAppointments}
              hint="Pending, confirmed or in progress."
              tone="warning"
            />
            <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Verified revenue
                </p>
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-success-50 text-success-700 dark:bg-success-700/20 dark:text-success-100">
                  <Wallet className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-lg font-semibold tracking-tight tabular-nums">
                {formatFee(data.analytics.revenue)}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Paid appointments confirmed by Stripe&apos;s signed webhook; refunded payments are
                excluded.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_minmax(0,1fr)]">
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3">
                <div>
                  <CardTitle>Verification queue</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {data.pendingTotal === 0
                      ? "No practitioner applications are waiting."
                      : `${data.pendingTotal} application${data.pendingTotal === 1 ? "" : "s"} waiting for credential review.`}
                  </p>
                </div>
                <Link
                  href="/dashboard/admin/verifications"
                  className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary-700 underline-offset-4 hover:underline sm:min-h-0 dark:text-primary-400"
                >
                  Open queue
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </CardHeader>
              <CardContent>
                {data.pending.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-6 text-center">
                    <CheckCircle2 className="mx-auto size-6 text-success-600" aria-hidden="true" />
                    <p className="mt-2 text-sm font-medium">Queue is clear</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      New applications appear here when practitioners submit their profiles.
                    </p>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {data.pending.map((doctor) => (
                      <li key={doctor._id}>
                        <Link
                          href="/dashboard/admin/verifications"
                          className="flex flex-col gap-2 rounded-lg border border-border p-4 transition-colors hover:border-primary-300 hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{doctor.name}</p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {doctor.headline} · {doctor.specialty}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {doctor.credentials?.length ?? 0} credential
                              {(doctor.credentials?.length ?? 0) === 1 ? "" : "s"} attached
                            </p>
                          </div>
                          <Badge tone="warning">Pending</Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-col gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="size-4 text-primary-600" aria-hidden="true" />
                    Patient ratings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-semibold tracking-tight">
                    {data.analytics.ratingCount > 0
                      ? formatRating(data.analytics.ratingAvg)
                      : "No reviews yet"}
                  </p>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {data.analytics.ratingCount > 0
                      ? `Across ${data.analytics.ratingCount} completed consultation review${data.analytics.ratingCount === 1 ? "" : "s"}.`
                      : "Ratings appear once patients review completed consultations."}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="size-4 text-primary-600" aria-hidden="true" />
                    Top specialties
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {data.analytics.topSpecialties.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No appointment data by specialty yet.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {data.analytics.topSpecialties.slice(0, 5).map((row) => (
                        <li
                          key={row.department}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <span className="truncate capitalize">
                            {row.department.replace(/-/g, " ") || "Unassigned"}
                          </span>
                          <span className="font-semibold tabular-nums">{row.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link
                    href="/dashboard/admin/analytics"
                    className="mt-4 inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary-700 underline-offset-4 hover:underline sm:min-h-0 dark:text-primary-400"
                  >
                    Full analytics
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/admin/users" className={buttonClasses({ variant: "outline", size: "sm" })}>
              <Users className="size-4" aria-hidden="true" />
              Manage users
            </Link>
            <Link href="/dashboard/admin/appointments" className={buttonClasses({ variant: "outline", size: "sm" })}>
              <ClipboardList className="size-4" aria-hidden="true" />
              Appointment oversight
            </Link>
            <Link href="/dashboard/admin/departments" className={buttonClasses({ variant: "outline", size: "sm" })}>
              <Building2 className="size-4" aria-hidden="true" />
              Departments
            </Link>
            <Link href="/dashboard/admin/messages" className={buttonClasses({ variant: "outline", size: "sm" })}>
              <Inbox className="size-4" aria-hidden="true" />
              Support inbox
            </Link>
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
