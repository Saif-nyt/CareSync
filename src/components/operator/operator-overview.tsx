"use client";

import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Star,
  Stethoscope,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { AppointmentStatusBadge } from "@/components/dashboard/appointment-status-badge";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { StatCard } from "@/components/dashboard/stat-card";
import { ClinicAccountPanel } from "@/components/operator/clinic-account-panel";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Appointment, DoctorDetail, OperatorAnalytics, Paginated } from "@/lib/api";
import { getMyDoctorProfile, getOperatorAnalytics, listAppointments } from "@/lib/endpoints";
import { formatDateTime, formatFee, formatRating } from "@/lib/format";
import { VERIFICATION_COPY } from "@/lib/roles";
import { useAuth } from "@/lib/session";
import { describeError, useAsyncData } from "@/lib/use-async-data";

interface OverviewData {
  profile: DoctorDetail | null;
  analytics: OperatorAnalytics | null;
  analyticsError: string | null;
  upcoming: Paginated<Appointment> | null;
  upcomingError: string | null;
  pendingTotal: number;
  pendingError: string | null;
}

export function OperatorOverview() {
  const { user } = useAuth();

  if (user?.providerType === "CLINIC") {
    return (
      <DashboardShell
        workspace="operator"
        title="Clinic workspace"
        description="What a clinic provider account can and cannot do in this release."
      >
        <ClinicAccountPanel />
      </DashboardShell>
    );
  }

  return <DoctorOverview />;
}

function DoctorOverview() {
  const { data, error, isLoading, reload } = useAsyncData<OverviewData>(async () => {
    const profile = await getMyDoctorProfile();

    if (!profile) {
      return {
        profile: null,
        analytics: null,
        analyticsError: null,
        upcoming: null,
        upcomingError: null,
        pendingTotal: 0,
        pendingError: null,
      };
    }

    const [analyticsRes, upcomingRes, pendingRes] = await Promise.allSettled([
      getOperatorAnalytics(),
      listAppointments({ scope: "upcoming", limit: 5 }),
      listAppointments({ status: "PENDING", limit: 1 }),
    ]);

    return {
      profile,
      analytics: analyticsRes.status === "fulfilled" ? analyticsRes.value : null,
      analyticsError:
        analyticsRes.status === "rejected" ? describeError(analyticsRes.reason) : null,
      upcoming: upcomingRes.status === "fulfilled" ? upcomingRes.value : null,
      upcomingError:
        upcomingRes.status === "rejected" ? describeError(upcomingRes.reason) : null,
      pendingTotal:
        pendingRes.status === "fulfilled" ? pendingRes.value.total : 0,
      pendingError: pendingRes.status === "rejected" ? describeError(pendingRes.reason) : null,
    };
  }, "operator-overview");

  const profile = data?.profile ?? null;
  const analytics = data?.analytics ?? null;
  const upcoming = data?.upcoming ?? null;
  const upcomingSorted = upcoming
    ? [...upcoming.items].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
    : [];

  return (
    <DashboardShell
      workspace="operator"
      title="Practitioner overview"
      description="Your verification status, upcoming patient queue and consultation activity."
      actions={
        <Link href="/dashboard/operator/schedule" className={buttonClasses({ size: "md" })}>
          <CalendarDays className="size-4" aria-hidden="true" />
          Manage schedule
        </Link>
      }
    >
      {isLoading && !data ? (
        <LoadingPanel rows={4} />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : data ? (
        <div className="flex flex-col gap-6">
          {!profile ? (
            <div className="rounded-lg border border-warning-500/40 bg-warning-50 p-5 dark:bg-warning-700/10">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Stethoscope className="size-4" aria-hidden="true" />
                Finish your professional profile
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Patients cannot find you in search or book a slot until you create your practitioner
                profile and an administrator verifies your credentials.
              </p>
              <Link
                href="/dashboard/operator/profile"
                className={buttonClasses({ size: "sm", className: "mt-3" })}
              >
                Create professional profile
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          ) : profile.verificationStatus !== "VERIFIED" ? (
            <div
              className={
                profile.verificationStatus === "REJECTED"
                  ? "rounded-lg border border-danger-500/40 bg-danger-50 p-5 dark:bg-danger-700/10"
                  : "rounded-lg border border-warning-500/40 bg-warning-50 p-5 dark:bg-warning-700/10"
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={VERIFICATION_COPY[profile.verificationStatus].tone}>
                  {VERIFICATION_COPY[profile.verificationStatus].label}
                </Badge>
                {profile.verificationNotes ? (
                  <span className="text-xs text-muted-foreground">
                    Reviewer notes: {profile.verificationNotes}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {VERIFICATION_COPY[profile.verificationStatus].description}
              </p>
              <Link
                href="/dashboard/operator/profile"
                className={buttonClasses({ variant: "outline", size: "sm", className: "mt-3" })}
              >
                Open professional profile
              </Link>
            </div>
          ) : null}

          {profile ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  icon={Clock}
                  label="Upcoming"
                  value={analytics?.totals.upcoming ?? upcoming?.total ?? 0}
                  hint="Pending, confirmed or in-progress consultations."
                  tone="primary"
                />
                <StatCard
                  icon={CheckCircle2}
                  label="Completed"
                  value={analytics?.totals.completed ?? "—"}
                  hint="Consultations marked completed."
                  tone="success"
                />
                <StatCard
                  icon={CalendarDays}
                  label="All appointments"
                  value={analytics?.totals.appointments ?? "—"}
                  hint="Every appointment booked with you."
                  tone="accent"
                />
                <StatCard
                  icon={Star}
                  label="Patient rating"
                  value={
                    analytics && analytics.totals.ratingCount > 0
                      ? formatRating(analytics.totals.ratingAvg)
                      : "No reviews yet"
                  }
                  hint={
                    analytics && analytics.totals.ratingCount > 0
                      ? `${analytics.totals.ratingCount} patient review${analytics.totals.ratingCount === 1 ? "" : "s"}`
                      : "Only completed consultations can be reviewed."
                  }
                  tone="warning"
                />
              </div>

              <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-md bg-success-50 text-success-700 dark:bg-success-700/20 dark:text-success-100">
                    <Wallet className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Verified revenue
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      Paid consultations confirmed by Stripe&apos;s signed webhook. Pending, failed
                      and refunded payments are excluded.
                    </p>
                  </div>
                </div>
                <p className="shrink-0 text-2xl font-semibold tracking-tight tabular-nums sm:text-right">
                  {analytics ? formatFee(analytics.totals.revenue) : "—"}
                </p>
              </div>

              {data.analyticsError ? (
                <div className="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
                  <p>
                    Detailed analytics are not available for this account right now:{" "}
                    {data.analyticsError}
                  </p>
                  {profile.verificationStatus !== "VERIFIED" ? (
                    <p className="mt-1">
                      Analytics unlock once an administrator verifies your credentials.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_minmax(0,1fr)]">
                <Card>
                  <CardHeader className="flex-row items-center justify-between gap-3">
                    <CardTitle>Upcoming appointments</CardTitle>
                    <Link
                      href="/dashboard/operator/queue"
                      className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary-700 underline-offset-4 hover:underline sm:min-h-0 dark:text-primary-400"
                    >
                      Open queue
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </CardHeader>
                  <CardContent>
                    {data.upcomingError ? (
                      <p className="rounded-lg border border-danger-500/30 bg-danger-50 p-4 text-sm text-danger-700 dark:bg-danger-700/10 dark:text-danger-100">
                        {data.upcomingError}
                      </p>
                    ) : upcomingSorted.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-6 text-center">
                        <p className="text-sm font-medium">No scheduled consultations coming up</p>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                          New bookings appear here as soon as patients request one of your published
                          slots. Keep your availability up to date so patients can find a time.
                        </p>
                        <Link
                          href="/dashboard/operator/schedule"
                          className={buttonClasses({ variant: "outline", size: "sm", className: "mt-4" })}
                        >
                          Manage availability
                        </Link>
                      </div>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {upcomingSorted.map((appointment) => (
                          <li
                            key={appointment._id}
                            className="flex flex-col gap-2 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{appointment.patientName}</p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {formatDateTime(appointment.scheduledAt)} ·{" "}
                                {appointment.mode === "ONLINE" ? "Online video" : "In-person"}
                              </p>
                            </div>
                            <AppointmentStatusBadge status={appointment.status} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                <div className="flex flex-col gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Patient queue</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-semibold tracking-tight">{data.pendingTotal}</p>
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {data.pendingTotal === 1
                          ? "appointment is waiting for your confirmation."
                          : "appointments are waiting for your confirmation."}
                      </p>
                      {data.pendingError ? (
                        <p className="mt-2 text-xs text-danger-600 dark:text-danger-300">
                          {data.pendingError}
                        </p>
                      ) : null}
                      <Link
                        href="/dashboard/operator/queue"
                        className={buttonClasses({ size: "sm", className: "mt-4" })}
                      >
                        <ClipboardList className="size-4" aria-hidden="true" />
                        Open queue
                      </Link>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Quick links</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      <Link
                        href="/dashboard/operator/schedule"
                        className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-surface-muted"
                      >
                        <span className="inline-flex items-center gap-2">
                          <CalendarDays className="size-4 text-primary-600" aria-hidden="true" />
                          Manage availability
                        </span>
                        <ArrowRight className="size-4 text-ink-400" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/dashboard/operator/analytics"
                        className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-surface-muted"
                      >
                        <span className="inline-flex items-center gap-2">
                          <BarChart3 className="size-4 text-primary-600" aria-hidden="true" />
                          Analytics
                        </span>
                        <ArrowRight className="size-4 text-ink-400" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/dashboard/operator/profile"
                        className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-surface-muted"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Stethoscope className="size-4 text-primary-600" aria-hidden="true" />
                          Professional profile
                        </span>
                        <ArrowRight className="size-4 text-ink-400" aria-hidden="true" />
                      </Link>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </DashboardShell>
  );
}
