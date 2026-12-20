"use client";

import { BarChart3, CheckCircle2, Clock, Star, Wallet } from "lucide-react";
import Link from "next/link";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { StatCard } from "@/components/dashboard/stat-card";
import { ClinicAccountPanel } from "@/components/operator/clinic-account-panel";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OperatorAnalytics } from "@/lib/api";
import { getOperatorAnalytics } from "@/lib/endpoints";
import { formatFee, formatRating } from "@/lib/format";
import { useAuth } from "@/lib/session";
import { useAsyncData } from "@/lib/use-async-data";

function monthLabel(month: string): string {
  const [year, mon] = month.split("-").map(Number);
  if (!year || !mon) return month;
  return new Date(year, mon - 1, 1).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
}

export function OperatorAnalyticsPage() {
  const { user } = useAuth();

  if (user?.providerType === "CLINIC") {
    return (
      <DashboardShell
        workspace="operator"
        title="Analytics"
        description="Practitioner analytics are available to verified doctor accounts."
      >
        <ClinicAccountPanel />
      </DashboardShell>
    );
  }

  return <DoctorAnalytics />;
}

function DoctorAnalytics() {
  const { data, error, isLoading, reload } = useAsyncData<OperatorAnalytics>(
    getOperatorAnalytics,
    "operator-analytics",
  );

  const maxAppointments = data
    ? Math.max(1, ...data.months.map((row) => row.appointments))
    : 1;

  return (
    <DashboardShell
      workspace="operator"
      title="Analytics"
      description="Appointment volume, patient ratings and verified revenue for your practice, calculated by the API from real appointments, reviews and Stripe-confirmed payments."
      actions={
        <Link href="/dashboard/operator/profile" className={buttonClasses({ variant: "outline", size: "md" })}>
          Professional profile
        </Link>
      }
    >
      {isLoading && !data ? (
        <LoadingPanel rows={4} />
      ) : error && !data ? (
        <div className="flex flex-col gap-4">
          <ErrorPanel message={error} onRetry={reload} />
          <div className="rounded-lg border border-border bg-surface-muted p-4 text-sm leading-relaxed text-muted-foreground">
            If your practitioner account is still awaiting verification, analytics unlock after an
            administrator approves your credentials.{" "}
            <Link
              href="/dashboard/operator/profile"
              className="font-semibold text-primary-700 underline-offset-4 hover:underline dark:text-primary-400"
            >
              Check verification status
            </Link>
          </div>
        </div>
      ) : data ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={BarChart3}
              label="Appointments"
              value={data.totals.appointments}
              hint="All appointments booked with you."
            />
            <StatCard
              icon={CheckCircle2}
              label="Completed"
              value={data.totals.completed}
              hint="Consultations marked completed."
              tone="success"
            />
            <StatCard
              icon={Clock}
              label="Upcoming"
              value={data.totals.upcoming}
              hint="Pending, confirmed or in progress."
              tone="accent"
            />
            <StatCard
              icon={Star}
              label="Patient rating"
              value={data.totals.ratingCount > 0 ? formatRating(data.totals.ratingAvg) : "No reviews yet"}
              hint={
                data.totals.ratingCount > 0
                  ? `${data.totals.ratingCount} review${data.totals.ratingCount === 1 ? "" : "s"} from completed consultations.`
                  : "Ratings appear after completed consultations are reviewed."
              }
              tone="warning"
            />
          </div>

          <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-success-50 text-success-700 dark:bg-success-700/20 dark:text-success-100">
                <Wallet className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Verified revenue
                </p>
                <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">
                  {formatFee(data.totals.revenue)}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Actual total of paid consultations confirmed by Stripe&apos;s signed webhook.
                  Pending, failed, expired, cancelled and refunded payments are excluded.
                </p>
              </div>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Monthly activity</CardTitle>
              <p className="text-sm text-muted-foreground">
                {data.months.length === 0
                  ? "Appointment and completion counts for recent months."
                  : `Appointment and completion counts for the last ${data.months.length} ${
                      data.months.length === 1 ? "month" : "months"
                    }.`}
              </p>
            </CardHeader>
            <CardContent>
              {data.months.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-strong p-5 text-sm text-muted-foreground">
                  No appointments recorded yet. Monthly activity appears after your first booking.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[36rem] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase tracking-[0.08em] text-muted-foreground">
                        <th scope="col" className="py-2.5 pr-4 font-semibold">
                          Month
                        </th>
                        <th scope="col" className="py-2.5 pr-4 font-semibold">
                          Appointments
                        </th>
                        <th scope="col" className="py-2.5 pr-4 font-semibold">
                          Completed
                        </th>
                        <th scope="col" className="py-2.5 font-semibold">
                          Revenue
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.months.map((row) => (
                        <tr key={row.month} className="border-b border-border last:border-0">
                          <th scope="row" className="py-3 pr-4 font-medium">
                            {monthLabel(row.month)}
                          </th>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-3">
                              <span className="w-6 text-right tabular-nums">{row.appointments}</span>
                              <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken">
                                <span
                                  className="block h-full rounded-full bg-primary-500"
                                  style={{ width: `${(row.appointments / maxAppointments) * 100}%` }}
                                />
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-4 tabular-nums">{row.completed}</td>
                          <td className="py-3 tabular-nums">{formatFee(row.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </DashboardShell>
  );
}
