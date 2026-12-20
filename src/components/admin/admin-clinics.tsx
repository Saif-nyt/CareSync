"use client";

import {
  BadgeCheck,
  Building2,
  Clock3,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Textarea } from "@/components/ui/input";
import type { ClinicSummary } from "@/lib/api";
import { listClinicsForAdmin, verifyClinic } from "@/lib/endpoints";
import { describeError, useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

type VerificationFilter = "PENDING" | "VERIFIED" | "REJECTED" | "ALL";
type Decision = "VERIFIED" | "REJECTED";

const FILTERS: Array<{ value: VerificationFilter; label: string }> = [
  { value: "PENDING", label: "Pending review" },
  { value: "VERIFIED", label: "Verified" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All clinics" },
];

const statusTone = {
  PENDING: "warning",
  VERIFIED: "success",
  REJECTED: "danger",
} as const;

const statusLabel = {
  PENDING: "Pending review",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
} as const;

export function AdminClinics() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<VerificationFilter>("PENDING");

  const { data, error, isLoading, reload, setData } = useAsyncData<ClinicSummary[]>(
    async () => {
      const result = await listClinicsForAdmin(filter === "ALL" ? undefined : filter);
      return result.items;
    },
    `admin-clinics:${filter}`,
  );

  const [target, setTarget] = useState<ClinicSummary | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [notes, setNotes] = useState("");
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  function openDecision(clinic: ClinicSummary, nextDecision: Decision) {
    setTarget(clinic);
    setDecision(nextDecision);
    setNotes("");
    setDialogError(null);
  }

  function closeDialog() {
    if (isWorking) return;
    setTarget(null);
    setDecision(null);
    setNotes("");
    setDialogError(null);
  }

  async function confirmDecision() {
    if (!target || !decision) return;
    const trimmedNotes = notes.trim();

    if (trimmedNotes.length > 500) {
      setDialogError("Reviewer notes must be 500 characters or fewer.");
      return;
    }

    setIsWorking(true);
    setDialogError(null);
    try {
      const updated = await verifyClinic(target._id, decision, trimmedNotes || undefined);
      setData((current) =>
        current
          ? current
              .map((item) => (item._id === updated._id ? updated : item))
              .filter((item) => filter === "ALL" || item.verificationStatus === filter)
          : current,
      );
      toast({
        tone: "success",
        title: decision === "VERIFIED" ? "Clinic approved" : "Clinic application rejected",
        description:
          decision === "VERIFIED"
            ? `${updated.name} is now listed in the public clinic directory.`
            : `${updated.name} can see your notes and resubmit updated details.`,
      });
      setTarget(null);
      setDecision(null);
      setNotes("");
    } catch (cause) {
      const message = describeError(cause, "The decision could not be saved.");
      setDialogError(message);
      toast({ tone: "error", title: "Could not update clinic verification", description: message });
    } finally {
      setIsWorking(false);
    }
  }

  const items = data ?? [];

  return (
    <DashboardShell
      workspace="admin"
      title="Clinic verification"
      description="Review clinic address, contact details and facilities before approving a profile for the public clinic directory."
      actions={
        <Button variant="outline" size="md" onClick={reload} disabled={isLoading}>
          Refresh queue
        </Button>
      }
    >
      <div
        role="tablist"
        aria-label="Filter clinics by verification status"
        className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface-muted p-1"
      >
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={filter === option.value}
            onClick={() => setFilter(option.value)}
            className={cn(
              "inline-flex min-h-11 items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 xl:min-h-0",
              filter === option.value
                ? "bg-surface font-semibold text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {isLoading && !data ? (
        <LoadingPanel className="mt-6" rows={4} />
      ) : error && !data ? (
        <ErrorPanel className="mt-6" message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={filter === "PENDING" ? Building2 : BadgeCheck}
          title={
            filter === "PENDING"
              ? "No clinic applications waiting"
              : filter === "VERIFIED"
                ? "No verified clinics yet"
                : filter === "REJECTED"
                  ? "No rejected clinics"
                  : "No clinic profiles yet"
          }
          description="Clinic operator accounts appear here after they submit a clinic profile."
        />
      ) : (
        <div className="mt-6 flex flex-col gap-5">
          <p className="text-sm text-muted-foreground">
            {items.length} clinic{items.length === 1 ? "" : "s"} in this view.
          </p>

          <ul className="flex flex-col gap-5">
            {items.map((clinic) => (
              <li
                key={clinic._id}
                className="rounded-lg border border-border bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold tracking-tight">{clinic.name}</h2>
                      <Badge tone={statusTone[clinic.verificationStatus]}>
                        {statusLabel[clinic.verificationStatus]}
                      </Badge>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" aria-hidden="true" />
                        {clinic.address}, {clinic.area ? `${clinic.area}, ` : ""}
                        {clinic.city}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="size-3.5" aria-hidden="true" />
                        {clinic.phone}
                      </span>
                      {clinic.email ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Mail className="size-3.5" aria-hidden="true" />
                            {clinic.email}
                          </span>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {clinic.verificationStatus !== "VERIFIED" ? (
                      <Button size="sm" onClick={() => openDecision(clinic, "VERIFIED")}>
                        <BadgeCheck className="size-4" aria-hidden="true" />
                        Approve
                      </Button>
                    ) : null}
                    {clinic.verificationStatus !== "REJECTED" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openDecision(clinic, "REJECTED")}
                        className="text-danger-700 dark:text-danger-300"
                      >
                        <XCircle className="size-4" aria-hidden="true" />
                        Reject
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      About the clinic
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                      {clinic.description}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      Facilities
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {clinic.facilities.length > 0 ? (
                        clinic.facilities.map((facility) => (
                          <Badge key={facility} tone="neutral">
                            {facility}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">None listed</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      Opening hours
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Clock3 className="size-3.5" aria-hidden="true" />
                      {clinic.hours || "Not provided"}
                    </p>
                  </div>
                </div>

                {clinic.verificationNotes ? (
                  <p className="mt-4 flex items-start gap-2 rounded-md bg-surface-muted p-3 text-sm">
                    <ShieldAlert
                      className="mt-0.5 size-4 shrink-0 text-ink-500"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="font-medium">Reviewer notes: </span>
                      {clinic.verificationNotes}
                    </span>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target && decision)}
        title={
          decision === "VERIFIED"
            ? `Approve ${target?.name ?? "this clinic"}?`
            : `Reject ${target?.name ?? "this clinic"}?`
        }
        description={
          decision === "VERIFIED"
            ? "Approving lists this clinic in the public clinic directory and marks the clinic operator as verified."
            : "Rejecting keeps the clinic out of the public directory. The clinic can read your notes and resubmit."
        }
        confirmLabel={decision === "VERIFIED" ? "Approve clinic" : "Reject clinic"}
        cancelLabel="Go back"
        tone={decision === "REJECTED" ? "danger" : "primary"}
        isConfirming={isWorking}
        onConfirm={() => void confirmDecision()}
        onClose={closeDialog}
      >
        <Field
          label="Reviewer notes (optional)"
          htmlFor="clinic-verification-notes"
          hint="Visible to the clinic operator. Maximum 500 characters."
          error={dialogError ?? undefined}
        >
          <Textarea
            id="clinic-verification-notes"
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              setDialogError(null);
            }}
            aria-invalid={Boolean(dialogError)}
            placeholder={
              decision === "VERIFIED"
                ? "e.g. Address and facility details confirmed."
                : "Explain what needs to be corrected before approval."
            }
            maxLength={520}
          />
        </Field>
      </ConfirmDialog>
    </DashboardShell>
  );
}
