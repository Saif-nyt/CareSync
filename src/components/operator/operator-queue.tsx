"use client";

import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileHeart,
  Play,
  UserCheck,
  UserX,
  XCircle,
} from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { AppointmentStatusBadge } from "@/components/dashboard/appointment-status-badge";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { AppointmentClinicalPanel } from "@/components/operator/clinical-panel";
import { ClinicAccountPanel } from "@/components/operator/clinic-account-panel";
import { PatientHistoryPanel } from "@/components/operator/patient-history-panel";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Textarea } from "@/components/ui/input";
import type { Appointment, AppointmentStatus, Paginated } from "@/lib/api";
import { APPOINTMENT_STATUS } from "@/lib/appointment-status";
import {
  cancelAppointment,
  listAppointments,
  markAppointmentAttendance,
  updateAppointmentStatus,
} from "@/lib/endpoints";
import { formatDateTime, formatFee } from "@/lib/format";
import { useAuth } from "@/lib/session";
import { describeError, useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

const filters: Array<{ value: "" | AppointmentStatus; label: string }> = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "NO_SHOW", label: "No show" },
  { value: "CANCELLED", label: "Cancelled" },
];

type DialogAction = "CANCEL" | "NO_SHOW";

export function OperatorQueue() {
  const { user } = useAuth();

  if (user?.providerType === "CLINIC") {
    return (
      <DashboardShell
        workspace="operator"
        title="Patient queue"
        description="Clinical records and patient queues are restricted to practitioner accounts."
      >
        <ClinicAccountPanel />
      </DashboardShell>
    );
  }

  return <DoctorQueue />;
}

function DoctorQueue() {
  const { toast } = useToast();
  const [status, setStatus] = useState<"" | AppointmentStatus>("");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);

  const [busy, setBusy] = useState<string | null>(null);
  const [dialogAction, setDialogAction] = useState<DialogAction | null>(null);
  const [dialogTarget, setDialogTarget] = useState<Appointment | null>(null);
  const [reason, setReason] = useState("");
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [isDialogWorking, setIsDialogWorking] = useState(false);

  const { data, error, isLoading, reload, setData } = useAsyncData<Paginated<Appointment>>(
    () => listAppointments({ status: status || undefined, scope: "all", page, limit: 10 }),
    JSON.stringify({ status, page }),
  );

  function selectFilter(next: "" | AppointmentStatus) {
    setStatus(next);
    setPage(1);
    setExpandedId(null);
    setHistoryId(null);
  }

  async function markAttendance(appointment: Appointment) {
    setBusy(`${appointment._id}:ATTENDANCE`);
    try {
      const updated = await markAppointmentAttendance(appointment._id);
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) => (item._id === updated._id ? updated : item)),
            }
          : current,
      );
      toast({
        tone: "success",
        title: "Attendance marked",
        description: `${appointment.patientName} is checked in for the ${formatDateTime(
          appointment.scheduledAt,
        )} appointment.`,
      });
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not mark attendance",
        description: describeError(cause),
      });
    } finally {
      setBusy(null);
    }
  }

  async function transition(appointment: Appointment, nextStatus: string) {
    setBusy(`${appointment._id}:${nextStatus}`);
    try {
      await updateAppointmentStatus(appointment._id, nextStatus);
      toast({
        tone: "success",
        title: "Appointment updated",
        description: `${appointment.patientName} is now marked ${nextStatus.replace("_", " ").toLowerCase()}.`,
      });
      reload();
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not update the appointment",
        description: describeError(cause),
      });
    } finally {
      setBusy(null);
    }
  }

  function openDialog(action: DialogAction, appointment: Appointment) {
    setDialogAction(action);
    setDialogTarget(appointment);
    setReason("");
    setDialogError(null);
  }

  async function confirmDialogAction() {
    if (!dialogTarget || !dialogAction) return;

    if (dialogAction === "CANCEL" && reason.trim().length < 3) {
      setDialogError("Please provide a short cancellation reason.");
      return;
    }

    setIsDialogWorking(true);
    setDialogError(null);
    try {
      const updated =
        dialogAction === "CANCEL"
          ? await cancelAppointment(dialogTarget._id, reason.trim())
          : await updateAppointmentStatus(dialogTarget._id, "NO_SHOW");
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) => (item._id === updated._id ? updated : item)),
            }
          : current,
      );
      toast({
        tone: "success",
        title: dialogAction === "CANCEL" ? "Appointment cancelled" : "Marked as no show",
        description:
          dialogAction === "CANCEL"
            ? "The slot is available again for other patients."
            : `${dialogTarget.patientName} was marked as not attending.`,
      });
      setDialogAction(null);
      setDialogTarget(null);
    } catch (cause) {
      const message = describeError(cause);
      setDialogError(message);
      toast({ tone: "error", title: "Could not update the appointment", description: message });
    } finally {
      setIsDialogWorking(false);
    }
  }

  return (
    <DashboardShell
      workspace="operator"
      title="Patient queue"
      description="Confirm requests, start consultations, mark attendance and record clinical notes or prescriptions for the patients you treat."
    >
      <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface-muted p-1" role="tablist" aria-label="Filter appointments by status">
        {filters.map((filter) => (
          <button
            key={filter.value || "all"}
            type="button"
            role="tab"
            aria-selected={status === filter.value}
            onClick={() => selectFilter(filter.value)}
            className={cn(
              "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors xl:min-h-0",
              status === filter.value
                ? "bg-surface font-semibold text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {error && !data ? (
        <ErrorPanel className="mt-6" message={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingPanel className="mt-6" rows={5} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={ClipboardList}
          title="No appointments in this view"
          description="Appointment requests appear here as soon as patients book one of your published slots."
        />
      ) : (
        <>
          <ul className="mt-6 flex flex-col gap-4">
            {data.items.map((appointment) => {
              const isExpanded = expandedId === appointment._id;
              const isHistoryOpen = historyId === appointment._id;
              const canOpenClinical =
                appointment.status === "IN_PROGRESS" || appointment.status === "COMPLETED";
              const canViewHistory =
                appointment.status === "CONFIRMED" ||
                appointment.status === "IN_PROGRESS" ||
                appointment.status === "COMPLETED";
              const isBusy = busy?.startsWith(`${appointment._id}:`);

              return (
                <li
                  key={appointment._id}
                  className="rounded-lg border border-border bg-surface p-5 shadow-card"
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold tracking-tight">
                            {appointment.patientName}
                          </h2>
                          <AppointmentStatusBadge status={appointment.status} />
                        </div>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock className="size-3.5" aria-hidden="true" />
                            {formatDateTime(appointment.scheduledAt)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {appointment.mode === "ONLINE" ? "Online video" : "In-person"}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatFee(appointment.fee)}</span>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {APPOINTMENT_STATUS[appointment.status].description}
                        </p>
                        {appointment.reason ? (
                          <p className="mt-2 rounded-md bg-surface-muted p-3 text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">Reason: </span>
                            {appointment.reason}
                          </p>
                        ) : null}
                        {appointment.attendanceMarkedAt ? (
                          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-success-700 dark:text-success-300">
                            <UserCheck className="size-3.5" aria-hidden="true" />
                            Attendance marked {formatDateTime(appointment.attendanceMarkedAt)}
                          </p>
                        ) : appointment.status === "CONFIRMED" ? (
                          <p className="mt-2 text-xs font-medium text-muted-foreground">
                            Attendance not marked yet
                          </p>
                        ) : null}
                        {appointment.status === "CANCELLED" && appointment.cancellationReason ? (
                          <p className="mt-2 text-sm text-danger-700 dark:text-danger-300">
                            Cancelled: {appointment.cancellationReason}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {appointment.status === "PENDING" ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => void transition(appointment, "CONFIRMED")}
                              disabled={isBusy}
                            >
                              <CheckCircle2 className="size-4" aria-hidden="true" />
                              Confirm
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openDialog("CANCEL", appointment)}
                              disabled={isBusy}
                              className="text-danger-700 dark:text-danger-300"
                            >
                              <XCircle className="size-4" aria-hidden="true" />
                              Cancel
                            </Button>
                          </>
                        ) : null}

                        {appointment.status === "CONFIRMED" ? (
                          <>
                            {!appointment.attendanceMarkedAt ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void markAttendance(appointment)}
                                disabled={isBusy}
                              >
                                <UserCheck className="size-4" aria-hidden="true" />
                                {busy === `${appointment._id}:ATTENDANCE`
                                  ? "Marking…"
                                  : "Mark attendance"}
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              onClick={() => void transition(appointment, "IN_PROGRESS")}
                              disabled={isBusy}
                            >
                              <Play className="size-4" aria-hidden="true" />
                              Start consultation
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openDialog("NO_SHOW", appointment)}
                              disabled={isBusy}
                            >
                              <UserX className="size-4" aria-hidden="true" />
                              No show
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openDialog("CANCEL", appointment)}
                              disabled={isBusy}
                              className="text-danger-700 dark:text-danger-300"
                            >
                              <XCircle className="size-4" aria-hidden="true" />
                              Cancel
                            </Button>
                          </>
                        ) : null}

                        {appointment.status === "IN_PROGRESS" ? (
                          <Button
                            size="sm"
                            onClick={() => void transition(appointment, "COMPLETED")}
                            disabled={isBusy}
                          >
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                            Complete consultation
                          </Button>
                        ) : null}

                        {canViewHistory ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setHistoryId((current) =>
                                current === appointment._id ? null : appointment._id,
                              )
                            }
                            aria-expanded={isHistoryOpen}
                          >
                            <FileHeart className="size-4" aria-hidden="true" />
                            Medical history
                            {isHistoryOpen ? (
                              <ChevronUp className="size-4" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="size-4" aria-hidden="true" />
                            )}
                          </Button>
                        ) : null}

                        {canOpenClinical ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setExpandedId((current) =>
                                current === appointment._id ? null : appointment._id,
                              )
                            }
                            aria-expanded={isExpanded}
                          >
                            {isExpanded ? (
                              <ChevronUp className="size-4" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="size-4" aria-hidden="true" />
                            )}
                            Notes &amp; prescriptions
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {isHistoryOpen && canViewHistory ? (
                      <PatientHistoryPanel patientId={appointment.patientId} />
                    ) : null}

                    {isExpanded && canOpenClinical ? (
                      <AppointmentClinicalPanel appointmentId={appointment._id} />
                    ) : null}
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

      <ConfirmDialog
        open={Boolean(dialogAction && dialogTarget)}
        title={dialogAction === "CANCEL" ? "Cancel this appointment?" : "Mark as no show?"}
        description={
          dialogAction === "CANCEL"
            ? "The slot will be released so another patient can book it."
            : "This closes the appointment as not attended. This cannot be undone."
        }
        confirmLabel={dialogAction === "CANCEL" ? "Cancel appointment" : "Mark no show"}
        cancelLabel="Go back"
        tone="danger"
        isConfirming={isDialogWorking}
        confirmDisabled={dialogAction === "CANCEL" && reason.trim().length < 3}
        onConfirm={() => void confirmDialogAction()}
        onClose={() => {
          if (!isDialogWorking) {
            setDialogAction(null);
            setDialogTarget(null);
          }
        }}
      >
        {dialogAction === "CANCEL" ? (
          <Field
            label="Reason for cancelling"
            htmlFor="operator-cancel-reason"
            required
            error={dialogError ?? undefined}
          >
            <Textarea
              id="operator-cancel-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setDialogError(null);
              }}
              aria-invalid={Boolean(dialogError)}
              placeholder="Shared with the patient on their appointment page."
            />
          </Field>
        ) : dialogError ? (
          <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
            {dialogError}
          </p>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}
