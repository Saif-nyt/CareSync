"use client";

import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Play,
  RefreshCw,
  UserX,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { AppointmentStatusBadge } from "@/components/dashboard/appointment-status-badge";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Select, Textarea } from "@/components/ui/input";
import type { Appointment, AppointmentStatus, Paginated } from "@/lib/api";
import { APPOINTMENT_STATUS } from "@/lib/appointment-status";
import { listAppointments, updateAppointmentStatus } from "@/lib/endpoints";
import { formatDate, formatDateTime, formatFee } from "@/lib/format";
import { APPOINTMENT_PAYMENT_STATUS } from "@/lib/payment-status";
import { describeError, useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

type Scope = "all" | "upcoming" | "past";

const SCOPES: Array<{ value: Scope; label: string }> = [
  { value: "all", label: "All appointments" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
];

const STATUS_ORDER: AppointmentStatus[] = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "NO_SHOW",
  "CANCELLED",
];

interface NextAction {
  status: AppointmentStatus;
  label: string;
}

/**
 * Admin oversight transitions mirror the API matrix:
 * PENDING → CONFIRMED/CANCELLED, CONFIRMED → IN_PROGRESS/NO_SHOW/CANCELLED,
 * IN_PROGRESS → COMPLETED/CANCELLED. Terminal states have no actions.
 */
const ADMIN_ACTIONS: Record<AppointmentStatus, NextAction[]> = {
  PENDING: [
    { status: "CONFIRMED", label: "Confirm" },
    { status: "CANCELLED", label: "Cancel" },
  ],
  CONFIRMED: [
    { status: "IN_PROGRESS", label: "Start consultation" },
    { status: "NO_SHOW", label: "No show" },
    { status: "CANCELLED", label: "Cancel" },
  ],
  IN_PROGRESS: [
    { status: "COMPLETED", label: "Complete" },
    { status: "CANCELLED", label: "Cancel" },
  ],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

const cancelledByLabels: Record<string, string> = {
  PATIENT: "cancelled by the patient",
  OPERATOR: "cancelled by the practitioner",
  ADMIN: "cancelled by an administrator",
};

function actionDialogCopy(status: AppointmentStatus): {
  title: string;
  description: string;
  confirmLabel: string;
  tone: "primary" | "danger";
} {
  switch (status) {
    case "CONFIRMED":
      return {
        title: "Confirm this appointment?",
        description:
          "The patient and practitioner will see the appointment as confirmed. This can still be cancelled or marked as a no-show later.",
        confirmLabel: "Confirm appointment",
        tone: "primary",
      };
    case "IN_PROGRESS":
      return {
        title: "Start this consultation?",
        description:
          "This records attendance and moves the appointment to in progress. The treating practitioner can then add clinical notes and prescriptions.",
        confirmLabel: "Start consultation",
        tone: "primary",
      };
    case "COMPLETED":
      return {
        title: "Complete this consultation?",
        description:
          "This closes the consultation as completed. Completed appointments cannot be reopened, cancelled or marked as a no-show.",
        confirmLabel: "Mark completed",
        tone: "primary",
      };
    case "NO_SHOW":
      return {
        title: "Mark as no show?",
        description:
          "This closes the appointment as not attended. This action cannot be undone.",
        confirmLabel: "Mark no show",
        tone: "danger",
      };
    case "CANCELLED":
      return {
        title: "Cancel this appointment?",
        description:
          "The slot is released for other patients and the reason below is stored on the appointment. This cannot be undone.",
        confirmLabel: "Cancel appointment",
        tone: "danger",
      };
    default:
      return {
        title: "Update appointment?",
        description: "",
        confirmLabel: "Update",
        tone: "primary",
      };
  }
}

export function AdminAppointments() {
  const { toast } = useToast();
  const [scope, setScope] = useState<Scope>("all");
  const [status, setStatus] = useState<"" | AppointmentStatus>("");
  const [page, setPage] = useState(1);

  const { data, error, isLoading, reload } = useAsyncData<Paginated<Appointment>>(
    () =>
      listAppointments({
        scope,
        status: status || undefined,
        page,
        limit: 8,
      }),
    JSON.stringify({ scope, status, page }),
  );

  // Admin oversight is an operational queue: keep it fresh when a patient books
  // from another tab/device, and refresh immediately when the admin returns to
  // this tab/window. The API responses are also no-store, so this always reads
  // the database rather than a cached payload.
  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    const timer = window.setInterval(refreshIfVisible, 15_000);
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [reload]);

  const [pending, setPending] = useState<{
    appointment: Appointment;
    status: AppointmentStatus;
  } | null>(null);
  const [reason, setReason] = useState("");
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  function openAction(appointment: Appointment, nextStatus: AppointmentStatus) {
    setPending({ appointment, status: nextStatus });
    setReason("");
    setDialogError(null);
  }

  function closeDialog() {
    if (isWorking) return;
    setPending(null);
    setReason("");
    setDialogError(null);
  }

  async function confirmAction() {
    if (!pending) return;
    const { appointment, status: nextStatus } = pending;

    if (nextStatus === "CANCELLED" && reason.trim().length < 3) {
      setDialogError("Add a short reason for cancelling (at least 3 characters).");
      return;
    }

    setIsWorking(true);
    setDialogError(null);
    try {
      await updateAppointmentStatus(
        appointment._id,
        nextStatus,
        nextStatus === "CANCELLED" ? reason.trim() : undefined,
      );
      toast({
        tone: "success",
        title: "Appointment updated",
        description: `${appointment.patientName}'s appointment is now ${APPOINTMENT_STATUS[
          nextStatus
        ].label.toLowerCase()}.`,
      });
      setPending(null);
      setReason("");
      reload();
    } catch (cause) {
      const message = describeError(cause);
      setDialogError(message);
      toast({ tone: "error", title: "Could not update the appointment", description: message });
    } finally {
      setIsWorking(false);
    }
  }

  const dialogCopy = pending ? actionDialogCopy(pending.status) : null;

  return (
    <DashboardShell
      workspace="admin"
      title="Appointment oversight"
      description="Review every appointment across CareSync and apply administrative status changes when a patient or practitioner cannot resolve an issue themselves."
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div
          role="tablist"
          aria-label="Appointment timeframe"
          className="flex w-fit flex-wrap gap-1 rounded-lg border border-border bg-surface-muted p-1"
        >
          {SCOPES.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={scope === option.value}
              onClick={() => {
                setScope(option.value);
                setPage(1);
              }}
              className={cn(
                "inline-flex min-h-11 items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:min-h-0",
                scope === option.value
                  ? "bg-surface font-semibold text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={reload}
            disabled={isLoading}
            aria-label="Refresh appointments"
          >
            <RefreshCw
              className={cn("size-4", isLoading && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </Button>
          <label htmlFor="admin-appointment-status" className="text-sm text-muted-foreground">
            Status
          </label>
          <Select
            id="admin-appointment-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | AppointmentStatus);
              setPage(1);
            }}
            className="w-48"
          >
            <option value="">Any status</option>
            {STATUS_ORDER.map((value) => (
              <option key={value} value={value}>
                {APPOINTMENT_STATUS[value].label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error && data ? (
        <p
          role="status"
          className="mt-4 rounded-lg border border-warning-500/30 bg-warning-50 p-3 text-sm text-warning-800 dark:bg-warning-700/10 dark:text-warning-100"
        >
          Refresh failed — showing the last loaded appointments. Retrying automatically.
        </p>
      ) : null}

      {error && !data ? (
        <ErrorPanel className="mt-6" message={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingPanel className="mt-6" rows={4} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={CalendarDays}
          title="No appointments in this view"
          description="Appointment requests appear here as soon as patients book a practitioner's published slot."
        />
      ) : (
        <>
          <p className="mt-6 text-sm text-muted-foreground">
            {data.total} appointment{data.total === 1 ? "" : "s"} match this view.
          </p>

          <ul className="mt-4 flex flex-col gap-4">
            {data.items.map((appointment) => {
              const actions = ADMIN_ACTIONS[appointment.status];
              return (
                <li
                  key={appointment._id}
                  className="rounded-lg border border-border bg-surface p-5 shadow-card"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold tracking-tight">
                          {appointment.patientName}
                        </h2>
                        <span className="text-sm text-muted-foreground">with</span>
                        <p className="text-sm font-medium">{appointment.doctorName}</p>
                        <AppointmentStatusBadge status={appointment.status} />
                      </div>

                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                        <span>{formatDateTime(appointment.scheduledAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {appointment.mode === "ONLINE" ? "Online video" : "In-person"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatFee(appointment.fee)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{APPOINTMENT_PAYMENT_STATUS[appointment.paymentStatus]?.label ?? "Unpaid"}</span>
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {APPOINTMENT_STATUS[appointment.status].description} Booked{" "}
                        {formatDate(appointment.createdAt)}.
                      </p>

                      {appointment.reason ? (
                        <p className="mt-3 rounded-md bg-surface-muted p-3 text-sm text-muted-foreground">
                          <span className="font-medium text-foreground">Patient&apos;s reason: </span>
                          {appointment.reason}
                        </p>
                      ) : null}

                      {appointment.status === "CANCELLED" ? (
                        <p className="mt-3 text-sm text-danger-700 dark:text-danger-300">
                          {appointment.cancelledBy
                            ? cancelledByLabels[appointment.cancelledBy] ?? "Cancelled"
                            : "Cancelled"}
                          {appointment.cancellationReason
                            ? `: ${appointment.cancellationReason}`
                            : "."}
                        </p>
                      ) : null}
                    </div>

                    {actions.length > 0 ? (
                      <div className="flex shrink-0 flex-wrap gap-2 lg:max-w-xs lg:justify-end">
                        {actions.map((action) => {
                          const next = action.status;
                          const isDanger = next === "CANCELLED" || next === "NO_SHOW";
                          const icon =
                            next === "CONFIRMED" ? (
                              <CheckCircle2 className="size-4" aria-hidden="true" />
                            ) : next === "IN_PROGRESS" ? (
                              <Play className="size-4" aria-hidden="true" />
                            ) : next === "COMPLETED" ? (
                              <ClipboardList className="size-4" aria-hidden="true" />
                            ) : next === "NO_SHOW" ? (
                              <UserX className="size-4" aria-hidden="true" />
                            ) : (
                              <XCircle className="size-4" aria-hidden="true" />
                            );

                          return (
                            <Button
                              key={next}
                              size="sm"
                              variant={
                                next === "CONFIRMED" || next === "IN_PROGRESS" || next === "COMPLETED"
                                  ? "primary"
                                  : "outline"
                              }
                              onClick={() => openAction(appointment, next)}
                              className={
                                isDanger
                                  ? "text-danger-700 dark:text-danger-300"
                                  : undefined
                              }
                            >
                              {icon}
                              {action.label}
                            </Button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="shrink-0 text-xs text-muted-foreground lg:max-w-xs lg:text-right">
                        No further status changes are possible from this state.
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {data.totalPages > 1 ? (
            <nav
              aria-label="Pagination"
              className="mt-6 flex items-center justify-between border-t border-border pt-5"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || isLoading}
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
                disabled={page >= data.totalPages || isLoading}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </nav>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        title={dialogCopy?.title ?? "Update appointment"}
        description={dialogCopy?.description}
        confirmLabel={dialogCopy?.confirmLabel}
        cancelLabel="Go back"
        tone={dialogCopy?.tone}
        isConfirming={isWorking}
        confirmDisabled={pending?.status === "CANCELLED" && reason.trim().length < 3}
        onConfirm={() => void confirmAction()}
        onClose={closeDialog}
      >
        {pending?.status === "CANCELLED" ? (
          <Field
            label="Reason for cancelling"
            htmlFor="admin-cancel-reason"
            required
            error={dialogError ?? undefined}
            hint="Stored on the appointment and visible to the patient and practitioner."
          >
            <Textarea
              id="admin-cancel-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setDialogError(null);
              }}
              aria-invalid={Boolean(dialogError)}
              placeholder="Explain why an administrator is cancelling this appointment."
            />
          </Field>
        ) : dialogError ? (
          <p role="alert" className="text-sm font-medium text-danger-700 dark:text-danger-300">
            {dialogError}
          </p>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}
