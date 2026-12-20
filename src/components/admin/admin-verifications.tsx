"use client";

import {
  BadgeCheck,
  Eye,
  EyeOff,
  ExternalLink,
  FileCheck2,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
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
import type { DoctorDetail } from "@/lib/api";
import {
  listAllDoctorsForAdmin,
  listPendingDoctors,
  setDoctorBadgeVisibility,
  verifyDoctor,
} from "@/lib/endpoints";
import { formatFee } from "@/lib/format";
import { useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

type VerificationFilter = "PENDING" | "VERIFIED" | "REJECTED" | "ALL";
type Decision = "VERIFIED" | "REJECTED";

const FILTERS: Array<{ value: VerificationFilter; label: string }> = [
  { value: "PENDING", label: "Pending review" },
  { value: "VERIFIED", label: "Verified" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All applications" },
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

async function fetchApplications(filter: VerificationFilter): Promise<DoctorDetail[]> {
  if (filter === "PENDING") {
    const result = await listPendingDoctors();
    return result.items;
  }
  const result = await listAllDoctorsForAdmin(filter === "ALL" ? undefined : filter);
  return result.items;
}

export function AdminVerifications() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<VerificationFilter>("PENDING");

  const { data, error, isLoading, reload, setData } = useAsyncData<DoctorDetail[]>(
    () => fetchApplications(filter),
    `admin-verifications:${filter}`,
  );

  const [target, setTarget] = useState<DoctorDetail | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [notes, setNotes] = useState("");
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  // Separate verification-badge visibility toggle (never changes verification status).
  const [badgeTarget, setBadgeTarget] = useState<DoctorDetail | null>(null);
  const [isTogglingBadge, setIsTogglingBadge] = useState(false);
  const [badgeError, setBadgeError] = useState<string | null>(null);

  function openBadgeToggle(doctor: DoctorDetail) {
    setBadgeTarget(doctor);
    setBadgeError(null);
  }

  function closeBadgeDialog() {
    if (isTogglingBadge) return;
    setBadgeTarget(null);
    setBadgeError(null);
  }

  async function confirmBadgeToggle() {
    if (!badgeTarget) return;
    const nextVisible = badgeTarget.badgeVisible === false;
    setIsTogglingBadge(true);
    setBadgeError(null);
    try {
      const updated = await setDoctorBadgeVisibility(badgeTarget._id, nextVisible);
      setData((current) =>
        current ? current.map((item) => (item._id === updated._id ? updated : item)) : current,
      );
      toast({
        tone: "success",
        title: nextVisible ? "Verification badge shown" : "Verification badge hidden",
        description: nextVisible
          ? `${updated.name}'s public profile and cards now display the verified badge.`
          : `${updated.name} remains verified and bookable; the badge is hidden from public view.`,
      });
      setBadgeTarget(null);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The badge visibility could not be saved.";
      setBadgeError(message);
      toast({ tone: "error", title: "Could not update badge visibility", description: message });
    } finally {
      setIsTogglingBadge(false);
    }
  }

  function openDecision(doctor: DoctorDetail, nextDecision: Decision) {
    setTarget(doctor);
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
      const updated = await verifyDoctor(target._id, decision, trimmedNotes || undefined);
      setData((current) =>
        current
          ? current
              .map((item) => (item._id === updated._id ? updated : item))
              .filter(
                (item) =>
                  filter === "ALL" || item.verificationStatus === filter,
              )
          : current,
      );
      toast({
        tone: "success",
        title: decision === "VERIFIED" ? "Practitioner approved" : "Application rejected",
        description:
          decision === "VERIFIED"
            ? `${updated.name} is now listed in public specialist search.`
            : `${updated.name} has been notified through their verification status.`,
      });
      setTarget(null);
      setDecision(null);
      setNotes("");
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "The decision could not be saved.";
      setDialogError(message);
      toast({ tone: "error", title: "Could not update verification", description: message });
    } finally {
      setIsWorking(false);
    }
  }

  const items = data ?? [];

  return (
    <DashboardShell
      workspace="admin"
      title="Practitioner verification"
      description="Review registration details, qualifications and credential links before approving a practitioner for public listing."
      actions={
        <Button variant="outline" size="md" onClick={reload} disabled={isLoading}>
          Refresh queue
        </Button>
      }
    >
      <div
        role="tablist"
        aria-label="Filter applications by verification status"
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
              "inline-flex min-h-11 items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:min-h-0",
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
          icon={filter === "PENDING" ? BadgeCheck : FileCheck2}
          title={
            filter === "PENDING"
              ? "No applications waiting"
              : filter === "VERIFIED"
                ? "No verified practitioners yet"
                : filter === "REJECTED"
                  ? "No rejected applications"
                  : "No applications yet"
          }
          description={
            filter === "PENDING"
              ? "New practitioner profiles appear here as soon as they submit their qualifications and registration details."
              : "Practitioner applications appear in this list once they complete a professional profile."
          }
        />
      ) : (
        <div className="mt-6 flex flex-col gap-5">
          <p className="text-sm text-muted-foreground">
            {items.length} application{items.length === 1 ? "" : "s"} in this view.
          </p>

          <ul className="flex flex-col gap-5">
            {items.map((doctor) => {
              const credentials = doctor.credentials ?? [];
              return (
                <li
                  key={doctor._id}
                  className="rounded-lg border border-border bg-surface p-5 shadow-card sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold tracking-tight">{doctor.name}</h2>
                        <Badge tone={statusTone[doctor.verificationStatus]}>
                          {statusLabel[doctor.verificationStatus]}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{doctor.headline}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Stethoscope className="size-3.5" aria-hidden="true" />
                          {doctor.specialty}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">
                          {doctor.departmentSlug.replace(/-/g, " ")}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5" aria-hidden="true" />
                          {doctor.area}, {doctor.city}
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      {doctor.verificationStatus !== "VERIFIED" ? (
                        <Button size="sm" onClick={() => openDecision(doctor, "VERIFIED")}>
                          <BadgeCheck className="size-4" aria-hidden="true" />
                          Approve
                        </Button>
                      ) : null}
                      {doctor.verificationStatus !== "REJECTED" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openDecision(doctor, "REJECTED")}
                          className="text-danger-700 dark:text-danger-300"
                        >
                          <XCircle className="size-4" aria-hidden="true" />
                          Reject
                        </Button>
                      ) : null}
                      {doctor.verificationStatus === "VERIFIED" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openBadgeToggle(doctor)}
                          aria-label={
                            doctor.badgeVisible === false
                              ? `Show verification badge for ${doctor.name}`
                              : `Hide verification badge for ${doctor.name}`
                          }
                        >
                          {doctor.badgeVisible === false ? (
                            <Eye className="size-4" aria-hidden="true" />
                          ) : (
                            <EyeOff className="size-4" aria-hidden="true" />
                          )}
                          {doctor.badgeVisible === false ? "Show badge" : "Hide badge"}
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  {doctor.verificationStatus === "VERIFIED" ? (
                    <p className="mt-3 text-xs text-muted-foreground">
                      Verification badge:{" "}
                      <span className="font-medium text-foreground">
                        {doctor.badgeVisible === false ? "Hidden from public profile" : "Visible on public profile"}
                      </span>
                      {" · "}Verification status itself is managed with Approve / Reject only.
                    </p>
                  ) : null}

                  <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Registration number
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium">
                        {doctor.registrationNumber || "Not provided"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Experience
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium">
                        {doctor.experienceYears} year{doctor.experienceYears === 1 ? "" : "s"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Consultation fee
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium">
                        {formatFee(doctor.consultationFee)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Modes
                      </dt>
                      <dd className="mt-1.5 flex flex-wrap gap-1.5">
                        {doctor.modes.map((mode) => (
                          <Badge key={mode} tone={mode === "ONLINE" ? "info" : "neutral"}>
                            {mode === "ONLINE" ? "Online" : "In-person"}
                          </Badge>
                        ))}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Qualifications
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium">
                        {doctor.qualifications.length > 0
                          ? doctor.qualifications.join(", ")
                          : "None listed"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Languages
                      </dt>
                      <dd className="mt-1.5 flex flex-wrap gap-1.5">
                        {doctor.languages.map((language) => (
                          <Badge key={language} tone="primary">
                            {language}
                          </Badge>
                        ))}
                      </dd>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-4">
                      <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Professional bio
                      </dt>
                      <dd className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                        {doctor.bio}
                      </dd>
                    </div>
                  </dl>

                  {doctor.verificationNotes ? (
                    <p className="mt-4 flex items-start gap-2 rounded-md bg-surface-muted p-3 text-sm">
                      <ShieldAlert
                        className="mt-0.5 size-4 shrink-0 text-ink-500"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="font-medium">Reviewer notes: </span>
                        {doctor.verificationNotes}
                      </span>
                    </p>
                  ) : null}

                  <div className="mt-5 border-t border-border pt-5">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      <ShieldCheck className="size-4" aria-hidden="true" />
                      Submitted credentials ({credentials.length})
                    </p>
                    {credentials.length === 0 ? (
                      <p className="mt-2 rounded-md border border-dashed border-border-strong bg-surface-muted p-3 text-sm text-muted-foreground">
                        No credential links were attached. Reject the application or ask the
                        practitioner to add documents before approving.
                      </p>
                    ) : (
                      <ul className="mt-2.5 flex flex-col gap-2">
                        {credentials.map((credential, index) => (
                          <li
                            key={`${credential.label}-${index}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2.5 text-sm"
                          >
                            <span className="font-medium">{credential.label}</span>
                            <a
                              href={credential.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 underline-offset-4 hover:underline dark:text-primary-400"
                            >
                              Review document
                              <ExternalLink className="size-3.5" aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target && decision)}
        title={
          decision === "VERIFIED"
            ? `Approve ${target?.name ?? "this practitioner"}?`
            : `Reject ${target?.name ?? "this application"}?`
        }
        description={
          decision === "VERIFIED"
            ? "Approving publishes this practitioner in public specialist search and unlocks their schedule, patient queue and analytics."
            : "Rejecting keeps this practitioner hidden from public search and tells them their credentials were not approved."
        }
        confirmLabel={decision === "VERIFIED" ? "Approve practitioner" : "Reject application"}
        cancelLabel="Go back"
        tone={decision === "REJECTED" ? "danger" : "primary"}
        isConfirming={isWorking}
        onConfirm={() => void confirmDecision()}
        onClose={closeDialog}
      >
        <Field
          label="Reviewer notes (optional)"
          htmlFor="verification-notes"
          hint="Shared with the practitioner on their professional profile. Maximum 500 characters."
          error={dialogError ?? undefined}
        >
          <Textarea
            id="verification-notes"
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              setDialogError(null);
            }}
            aria-invalid={Boolean(dialogError)}
            placeholder={
              decision === "VERIFIED"
                ? "e.g. Registration and degree documents verified."
                : "Explain what is missing or could not be verified."
            }
            maxLength={520}
          />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(badgeTarget)}
        title={
          badgeTarget?.badgeVisible === false
            ? `Show the verification badge for ${badgeTarget?.name ?? "this practitioner"}?`
            : `Hide the verification badge for ${badgeTarget?.name ?? "this practitioner"}?`
        }
        description={
          badgeTarget?.badgeVisible === false
            ? "The verified badge will appear again on the public profile, specialist cards and search results. The practitioner is already verified."
            : "The verified badge will be hidden from the public profile, specialist cards and search results. The practitioner remains verified, active and bookable — only the badge visibility changes."
        }
        confirmLabel={badgeTarget?.badgeVisible === false ? "Show badge" : "Hide badge"}
        cancelLabel="Go back"
        tone="primary"
        isConfirming={isTogglingBadge}
        onConfirm={() => void confirmBadgeToggle()}
        onClose={closeBadgeDialog}
      >
        {badgeError ? (
          <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
            {badgeError}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            This action is recorded in the audit log as a badge visibility change and does not alter
            the practitioner&apos;s verification status.
          </p>
        )}
      </ConfirmDialog>
    </DashboardShell>
  );
}
