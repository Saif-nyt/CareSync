"use client";

import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  FileText,
  Pill,
  Search,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { AppointmentStatusBadge } from "@/components/dashboard/appointment-status-badge";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  AppointmentPaymentBadge,
  PaymentStatusBadge,
} from "@/components/payments/payment-status-badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  Appointment,
  ClinicalRecord,
  Paginated,
  Payment,
  Prescription,
} from "@/lib/api";
import { listAppointments, listMyPayments, getMyRecords } from "@/lib/endpoints";
import { formatDateTime, formatFee } from "@/lib/format";
import { useAuth } from "@/lib/session";
import { useAsyncData } from "@/lib/use-async-data";

interface OverviewData {
  upcoming: Paginated<Appointment>;
  past: Paginated<Appointment>;
  records: { records: ClinicalRecord[]; prescriptions: Prescription[] };
  payments: Paginated<Payment>;
}

export function PatientOverview() {
  const { user } = useAuth();
  const { data, error, isLoading, reload } = useAsyncData<OverviewData>(
    async () => {
      const [upcoming, past, records, payments] = await Promise.all([
        listAppointments({ scope: "upcoming", limit: 5 }),
        listAppointments({ scope: "past", limit: 1 }),
        getMyRecords(),
        listMyPayments({ limit: 4 }),
      ]);
      return { upcoming, past, records, payments };
    },
    "patient-overview",
  );

  const upcomingSorted = data
    ? [...data.upcoming.items].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
    : [];

  return (
    <DashboardShell
      workspace="patient"
      title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
      description="Your upcoming consultations, clinical records and saved specialists in one place."
      actions={
        <Link href="/specialists" className={buttonClasses({ size: "md" })}>
          <Search className="size-4" aria-hidden="true" />
          Find a specialist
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
              icon={CalendarDays}
              label="Upcoming"
              value={data.upcoming.total}
              hint="Requested, confirmed or in-progress consultations ahead."
            />
            <StatCard
              icon={ClipboardList}
              label="Previous & closed"
              value={data.past.total}
              hint="Completed, cancelled and no-show appointments."
              tone="accent"
            />
            <StatCard
              icon={FileText}
              label="Consultation notes"
              value={data.records.records.length}
              hint="Notes shared by practitioners who treated you."
              tone="info"
            />
            <StatCard
              icon={Pill}
              label="Prescriptions"
              value={data.records.prescriptions.length}
              hint="Prescriptions issued after your consultations."
              tone="success"
            />
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_minmax(0,1fr)]">
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3">
                <CardTitle>Upcoming appointments</CardTitle>
                <Link
                  href="/dashboard/patient/appointments"
                  className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary-700 underline-offset-4 hover:underline xl:min-h-0 dark:text-primary-400"
                >
                  View all
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </CardHeader>
              <CardContent>
                {upcomingSorted.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-6 text-center">
                    <p className="text-sm font-medium">No upcoming appointments</p>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      Browse verified specialists and book a live slot when you are ready.
                    </p>
                    <Link
                      href="/specialists"
                      className={buttonClasses({ variant: "outline", size: "sm", className: "mt-4" })}
                    >
                      Browse specialists
                    </Link>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {upcomingSorted.map((appointment) => (
                      <li key={appointment._id}>
                        <Link
                          href={`/dashboard/patient/appointments/${appointment._id}`}
                          className="flex flex-col gap-2 rounded-lg border border-border p-4 transition-colors hover:border-primary-300 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{appointment.doctorName}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {formatDateTime(appointment.scheduledAt)} ·{" "}
                              {appointment.mode === "ONLINE" ? "Online video" : "In-person"} ·{" "}
                              {formatFee(appointment.fee)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <AppointmentPaymentBadge status={appointment.paymentStatus} />
                            <AppointmentStatusBadge status={appointment.status} />
                          </div>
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
                  <CardTitle>Quick links</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Link
                    href="/assistant"
                    className="flex items-center justify-between rounded-md border border-primary-200 bg-primary-50/60 px-4 py-3 text-sm font-medium text-primary-900 transition-colors hover:bg-primary-50 dark:border-primary-900 dark:bg-primary-950/40 dark:text-primary-100 dark:hover:bg-primary-950"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="size-4 text-primary-600 dark:text-primary-300" aria-hidden="true" />
                      Ask the AI Health Assistant
                    </span>
                    <ArrowRight className="size-4 text-primary-600 dark:text-primary-300" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/dashboard/patient/payments"
                    className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-surface-muted"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Wallet className="size-4 text-primary-600" aria-hidden="true" />
                      Payment history &amp; receipts
                    </span>
                    <ArrowRight className="size-4 text-ink-400" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/dashboard/patient/records"
                    className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-surface-muted"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FileText className="size-4 text-primary-600" aria-hidden="true" />
                      Medical profile &amp; records
                    </span>
                    <ArrowRight className="size-4 text-ink-400" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/dashboard/patient/saved"
                    className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-surface-muted"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Star className="size-4 text-primary-600" aria-hidden="true" />
                      Saved specialists
                    </span>
                    <ArrowRight className="size-4 text-ink-400" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/specialists"
                    className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-surface-muted"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Search className="size-4 text-primary-600" aria-hidden="true" />
                      Find a specialist
                    </span>
                    <ArrowRight className="size-4 text-ink-400" aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex-row items-center justify-between gap-3">
                  <CardTitle>Recent payments</CardTitle>
                  <Link
                    href="/dashboard/patient/payments"
                    className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary-700 underline-offset-4 hover:underline xl:min-h-0 dark:text-primary-400"
                  >
                    View all
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </CardHeader>
                <CardContent>
                  {data.payments.items.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-4 text-sm leading-relaxed text-muted-foreground">
                      No payments yet. Pay a consultation fee through Stripe Checkout and the
                      receipt appears here.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2.5">
                      {data.payments.items.map((payment) => (
                        <li
                          key={payment._id}
                          className="flex items-center justify-between gap-3 rounded-md border border-border px-3.5 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{payment.doctorName}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {formatFee(payment.amount)} ·{" "}
                              {formatDateTime(payment.paidAt ?? payment.createdAt)}
                            </p>
                          </div>
                          <PaymentStatusBadge status={payment.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
