"use client";

import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock,
  Star,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PlatformAnalytics } from "@/lib/api";
import { getPlatformAnalytics } from "@/lib/endpoints";
import Link from "next/link";

import { formatFee, formatRating } from "@/lib/format";
import { useAsyncData } from "@/lib/use-async-data";

function monthLabel(month: string): string {
  const [year, mon] = month.split("-").map(Number);
  if (!year || !mon) return month;
  return new Date(year, mon - 1, 1).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
}

export function AdminAnalytics() {
  const { data, error, isLoading, reload } = useAsyncData<PlatformAnalytics>(
    getPlatformAnalytics,
    "admin-analytics",
  );

  const maxMonthly = data ? Math.max(1, ...data.monthly.map((row) => row.appointments)) : 1;
  const maxSpecialty = data
    ? Math.max(1, ...data.topSpecialties.map((row) => row.count))
    : 1;

  return (
    <DashboardShell
      workspace="admin"
      title="Platform analytics"
      description="Aggregate activity across accounts, practitioners, appointments and reviews, calculated directly from the database."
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
              label="Accounts"
              value={data.users}
              hint={`${data.patients} patients · ${data.operators} operators`}
            />
            <StatCard
              icon={Stethoscope}
              label="Practitioners"
              value={data.verifiedDoctors}
              hint={`${data.pendingDoctors} awaiting verification`}
              tone="success"
            />
            <StatCard
              icon={CalendarDays}
              label="Appointments"
              value={data.appointments}
              hint={`${data.activeAppointments} active · ${data.completedAppointments} completed`}
              tone="accent"
            />
            <StatCard
              icon={Star}
              label="Average rating"
              value={data.ratingCount > 0 ? formatRating(data.ratingAvg) : "No reviews yet"}
              hint={
                data.ratingCount > 0
                  ? `${data.ratingCount} review${data.ratingCount === 1 ? "" : "s"}`
                  : "No completed consultations reviewed."
              }
              tone="warning"
            />
          </div>

          <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-success-50 text-success-700 dark:bg-success-700/20 dark:text-success-100">
                  <Wallet className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Verified revenue
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">
                    {formatFee(data.revenue)}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Sum of paid appointments verified by Stripe&apos;s signed webhook. Pending,
                    failed, cancelled, expired and refunded payments are excluded.
                  </p>
                </div>
              </div>
              <Link
                href="/dashboard/admin/payments"
                className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold text-primary-700 underline-offset-4 hover:underline sm:min-h-0 dark:text-primary-400"
              >
                Audit transactions
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="size-4 text-primary-600" aria-hidden="true" />
                  Top specialties by appointments
                </CardTitle>
              </CardHeader>
              <CardContent>
                {data.topSpecialties.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border-strong p-5 text-sm text-muted-foreground">
                    No appointments have been booked yet.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-3.5">
                    {data.topSpecialties.map((row) => (
                      <li key={row.department}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium capitalize">
                            {row.department.replace(/-/g, " ") || "Unassigned"}
                          </span>
                          <span className="tabular-nums text-muted-foreground">{row.count}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-sunken">
                          <div
                            className="h-full rounded-full bg-primary-500"
                            style={{ width: `${(row.count / maxSpecialty) * 100}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="size-4 text-primary-600" aria-hidden="true" />
                  Monthly appointment volume
                </CardTitle>
              </CardHeader>
              <CardContent>
                {data.monthly.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border-strong p-5 text-sm text-muted-foreground">
                    No monthly appointment data yet.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-3.5">
                    {data.monthly.map((row) => (
                      <li key={row.month}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium">{monthLabel(row.month)}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {row.appointments}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-sunken">
                          <div
                            className="h-full rounded-full bg-accent-500"
                            style={{ width: `${(row.appointments / maxMonthly) * 100}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              icon={CheckCircle2}
              label="Completed appointments"
              value={data.completedAppointments}
              tone="success"
            />
            <StatCard
              icon={Clock}
              label="Active appointments"
              value={data.activeAppointments}
              tone="warning"
            />
            <StatCard
              icon={Stethoscope}
              label="Clinic records"
              value={data.clinics}
              tone="info"
            />
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
