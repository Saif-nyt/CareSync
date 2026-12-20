"use client";

import { CalendarDays, ChevronRight, CreditCard, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AppointmentStatusBadge } from "@/components/dashboard/appointment-status-badge";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { AppointmentPaymentBadge } from "@/components/payments/payment-status-badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import type { Appointment, AppointmentStatus, Paginated } from "@/lib/api";
import { APPOINTMENT_STATUS_ORDER } from "@/lib/appointment-status";
import { listAppointments } from "@/lib/endpoints";
import { formatDateTime, formatFee } from "@/lib/format";
import { canPayAppointment, paymentActionLabel } from "@/lib/payment-status";
import { useAsyncData } from "@/lib/use-async-data";

type Scope = "upcoming" | "past" | "all";

const scopeLabels: Record<Scope, string> = {
  upcoming: "Upcoming",
  past: "Past",
  all: "All",
};

export function PatientAppointments() {
  const [scope, setScope] = useState<Scope>("upcoming");
  const [status, setStatus] = useState<"" | AppointmentStatus>("");
  const [page, setPage] = useState(1);

  const { data, error, isLoading, reload } = useAsyncData<Paginated<Appointment>>(
    () => listAppointments({ scope, status: status || undefined, page, limit: 10 }),
    JSON.stringify({ scope, status, page }),
  );

  function selectScope(next: Scope) {
    setScope(next);
    setPage(1);
  }

  return (
    <DashboardShell
      workspace="patient"
      title="My appointments"
      description="Every consultation you have requested, with its current status and details."
      actions={
        <Link href="/specialists" className={buttonClasses({ size: "md" })}>
          <Search className="size-4" aria-hidden="true" />
          Book a specialist
        </Link>
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Appointment scope" className="flex gap-1 rounded-lg border border-border bg-surface-muted p-1">
          {(Object.keys(scopeLabels) as Scope[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={scope === key}
              onClick={() => selectScope(key)}
              className={
                scope === key
                  ? "inline-flex min-h-11 items-center rounded-md bg-surface px-3.5 py-1.5 text-sm font-semibold text-foreground shadow-sm sm:min-h-0"
                  : "inline-flex min-h-11 items-center rounded-md px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground sm:min-h-0"
              }
            >
              {scopeLabels[key]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="patient-appointment-status" className="text-sm text-muted-foreground">
            Status
          </label>
          <Select
            id="patient-appointment-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | AppointmentStatus);
              setPage(1);
            }}
            className="w-48"
          >
            <option value="">Any status</option>
            {APPOINTMENT_STATUS_ORDER.map((value) => (
              <option key={value} value={value}>
                {value.replace("_", " ").toLowerCase()}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error && !data ? (
        <ErrorPanel className="mt-6" message={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingPanel className="mt-6" rows={5} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={CalendarDays}
          title="No appointments found"
          description={
            scope === "upcoming"
              ? "You have no upcoming consultations. Browse verified specialists to request one."
              : "No appointments match these filters."
          }
          action={
            <Link href="/specialists" className={buttonClasses({ size: "md" })}>
              Find a specialist
            </Link>
          }
        />
      ) : (
        <>
          <ul className="mt-6 flex flex-col gap-3">
            {data.items.map((appointment) => (
              <li key={appointment._id}>
                <article className="rounded-lg border border-border bg-surface p-5 shadow-card">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold tracking-tight">
                          {appointment.doctorName}
                        </h2>
                        <AppointmentStatusBadge status={appointment.status} />
                        <AppointmentPaymentBadge status={appointment.paymentStatus} />
                      </div>
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {formatDateTime(appointment.scheduledAt)} ·{" "}
                        {appointment.mode === "ONLINE" ? "Online video" : "In-person"} ·{" "}
                        {formatFee(appointment.fee)}
                      </p>
                      {appointment.reason ? (
                        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                          Reason: {appointment.reason}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {canPayAppointment(appointment) ? (
                        <Link
                          href={`/checkout?appointmentId=${appointment._id}`}
                          className={buttonClasses({ size: "sm" })}
                        >
                          <CreditCard className="size-4" aria-hidden="true" />
                          {paymentActionLabel(appointment)}
                        </Link>
                      ) : null}
                      <Link
                        href={`/dashboard/patient/appointments/${appointment._id}`}
                        className={buttonClasses({ variant: "outline", size: "sm" })}
                      >
                        Details
                        <ChevronRight className="size-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>

          {data.totalPages > 1 ? (
            <nav
              aria-label="Pagination"
              className="mt-6 flex items-center justify-between border-t border-border pt-5"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <p className="text-sm text-muted-foreground">
                Page {data.page} of {data.totalPages}
              </p>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </DashboardShell>
  );
}
