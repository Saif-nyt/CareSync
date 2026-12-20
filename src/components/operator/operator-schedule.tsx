"use client";

import { Building2, CalendarPlus, CalendarX2, Clock, Pencil, Save, Trash2, Video } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { ClinicAccountPanel } from "@/components/operator/clinic-account-panel";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input, Select } from "@/components/ui/input";
import type { ClinicAffiliation, ConsultationMode, DoctorDetail, Slot } from "@/lib/api";
import {
  createSlot,
  deleteSlot,
  getMyDoctorProfile,
  listClinicAffiliations,
  listSlots,
  updateSlot,
} from "@/lib/endpoints";
import {
  formatDate,
  formatFee,
  formatTime,
  toDateInputValue,
  toTimeInputValue,
} from "@/lib/format";
import { useAuth } from "@/lib/session";
import { describeError, useAsyncData } from "@/lib/use-async-data";

interface ScheduleData {
  profile: DoctorDetail | null;
  slots: Slot[];
  /** Verified, active clinics the doctor is authorised to assign to slots. */
  affiliations: ClinicAffiliation[];
}

const slotStatusTone = {
  AVAILABLE: "success",
  BOOKED: "primary",
  CANCELLED: "neutral",
} as const;

export function OperatorSchedule() {
  const { user } = useAuth();

  if (user?.providerType === "CLINIC") {
    return (
      <DashboardShell
        workspace="operator"
        title="Schedule"
        description="Availability is created from a verified practitioner profile."
      >
        <ClinicAccountPanel />
      </DashboardShell>
    );
  }

  return <DoctorSchedule />;
}

function DoctorSchedule() {
  const { toast } = useToast();
  const { data, error, isLoading, reload } = useAsyncData<ScheduleData>(async () => {
    const profile = await getMyDoctorProfile();
    if (!profile) return { profile: null, slots: [], affiliations: [] };
    const [result, affiliationsResult] = await Promise.all([
      listSlots({ doctorId: profile._id, limit: 200 }),
      listClinicAffiliations().catch(() => ({ items: [] as ClinicAffiliation[] })),
    ]);
    return {
      profile,
      slots: [...result.items].sort((a, b) => a.startAt.localeCompare(b.startAt)),
      affiliations: affiliationsResult.items,
    };
  }, "operator-schedule");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [fee, setFee] = useState("");
  const [mode, setMode] = useState<ConsultationMode>("ONLINE");
  /** Empty string = independent practice (clinicId null on the slot). */
  const [clinicId, setClinicId] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Slot | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const profile = data?.profile ?? null;
  const slots = data?.slots ?? [];
  const affiliations = data?.affiliations ?? [];
  const clinicNameById = new Map(affiliations.map((clinic) => [clinic._id, clinic.name]));

  function resetForm(defaultFee?: number) {
    setEditingId(null);
    setDate("");
    setStartTime("");
    setEndTime("");
    setFee(defaultFee !== undefined ? String(defaultFee) : "");
    setMode("ONLINE");
    setClinicId("");
    setFormError(null);
  }

  function startEdit(slot: Slot) {
    setEditingId(slot._id);
    setDate(toDateInputValue(new Date(slot.startAt)));
    setStartTime(toTimeInputValue(new Date(slot.startAt)));
    setEndTime(toTimeInputValue(new Date(slot.endAt)));
    setFee(String(slot.fee));
    setMode(slot.mode);
    setClinicId(
      slot.clinicId && affiliations.some((clinic) => clinic._id === slot.clinicId)
        ? slot.clinicId
        : "",
    );
    setFormError(null);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!date || !startTime || !endTime) {
      setFormError("Choose a date, start time and end time.");
      return;
    }

    const feeNumber = Number(fee);
    if (!Number.isFinite(feeNumber) || feeNumber < 0 || feeNumber > 100000) {
      setFormError("Enter a consultation fee between 0 and 100,000.");
      return;
    }

    if (endTime <= startTime) {
      setFormError("The end time must be after the start time.");
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      const selectedClinicId = clinicId || null;
      if (editingId) {
        await updateSlot(editingId, { date, startTime, endTime, fee: feeNumber, mode, clinicId: selectedClinicId });
        toast({ tone: "success", title: "Availability updated" });
      } else {
        await createSlot({ date, startTime, endTime, fee: feeNumber, mode, clinicId: selectedClinicId });
        toast({ tone: "success", title: "Availability added" });
      }
      resetForm(profile?.consultationFee);
      reload();
    } catch (cause) {
      const message = describeError(cause);
      setFormError(message);
      toast({ tone: "error", title: "Could not save availability", description: message });
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteSlot(deleteTarget._id);
      toast({ tone: "success", title: "Slot removed" });
      setDeleteTarget(null);
      if (editingId === deleteTarget._id) resetForm(profile?.consultationFee);
      reload();
    } catch (cause) {
      const message = describeError(cause);
      toast({ tone: "error", title: "Could not remove the slot", description: message });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }

  const grouped = slots.reduce<Record<string, Slot[]>>((accumulator, slot) => {
    const key = toDateInputValue(new Date(slot.startAt));
    (accumulator[key] ??= []).push(slot);
    return accumulator;
  }, {});

  return (
    <DashboardShell
      workspace="operator"
      title="Availability"
      description="Publish consultation slots patients can book. Overlapping slots are rejected by the server so one time range never holds two openings."
    >
      {isLoading && !data ? (
        <LoadingPanel rows={4} />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : !profile ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 p-6">
            <p className="text-sm font-semibold">Create your professional profile first</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Availability is attached to your practitioner profile. Add your qualifications and
              registration details, then return here to publish slots.
            </p>
            <Link
              href="/dashboard/operator/profile"
              className={buttonClasses({ size: "sm" })}
            >
              Open professional profile
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[22rem_minmax(0,1fr)] xl:items-start">
          <Card className="lg:sticky lg:top-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarPlus className="size-4 text-primary-600" aria-hidden="true" />
                {editingId ? "Edit slot" : "Add availability"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                <Field label="Date" htmlFor="slot-date" required hint="Choose a future date.">
                  <Input
                    id="slot-date"
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start time" htmlFor="slot-start" required>
                    <Input
                      id="slot-start"
                      type="time"
                      value={startTime}
                      onChange={(event) => setStartTime(event.target.value)}
                    />
                  </Field>
                  <Field label="End time" htmlFor="slot-end" required>
                    <Input
                      id="slot-end"
                      type="time"
                      value={endTime}
                      onChange={(event) => setEndTime(event.target.value)}
                    />
                  </Field>
                </div>

                <Field label="Fee (BDT)" htmlFor="slot-fee" required>
                  <Input
                    id="slot-fee"
                    type="number"
                    min={0}
                    max={100000}
                    value={fee}
                    onChange={(event) => setFee(event.target.value)}
                    placeholder={String(profile.consultationFee)}
                  />
                </Field>

                <Field label="Consultation mode" htmlFor="slot-mode" required>
                  <Select
                    id="slot-mode"
                    value={mode}
                    onChange={(event) => setMode(event.target.value as ConsultationMode)}
                  >
                    <option value="ONLINE">Online video</option>
                    <option value="IN_PERSON">In-person</option>
                  </Select>
                </Field>

                <Field
                  label="Clinic affiliation (optional)"
                  htmlFor="slot-clinic"
                  hint={
                    affiliations.length === 0
                      ? "No verified clinics are linked to your account yet. Your slot will be published as an independent practice."
                      : "Only verified clinics linked to your practitioner profile or operator account are listed."
                  }
                >
                  <Select
                    id="slot-clinic"
                    value={clinicId}
                    onChange={(event) => setClinicId(event.target.value)}
                  >
                    <option value="">Independent practice (no clinic)</option>
                    {affiliations.map((clinic) => (
                      <option key={clinic._id} value={clinic._id}>
                        {clinic.name} — {clinic.area ? `${clinic.area}, ` : ""}
                        {clinic.city}
                      </option>
                    ))}
                  </Select>
                </Field>

                {formError ? (
                  <p role="alert" className="rounded-md border border-danger-500/30 bg-danger-50 p-3 text-sm text-danger-700 dark:bg-danger-700/10 dark:text-danger-100">
                    {formError}
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={isSaving}>
                    {editingId ? (
                      <Save className="size-4" aria-hidden="true" />
                    ) : (
                      <CalendarPlus className="size-4" aria-hidden="true" />
                    )}
                    {isSaving ? "Saving…" : editingId ? "Save changes" : "Add slot"}
                  </Button>
                  {editingId ? (
                    <Button
                      variant="outline"
                      onClick={() => resetForm(profile.consultationFee)}
                      disabled={isSaving}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  Slots must be in the future and at least 10 minutes long. Once booked, a slot cannot
                  be edited or removed until the appointment is cancelled.
                </p>
              </form>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4">
            {slots.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-8 text-center">
                <p className="text-sm font-medium">No availability published</p>
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                  Add your first slot with the form. Patients only see slots whose date is still in
                  the future.
                </p>
              </div>
            ) : (
              (Object.keys(grouped) as string[]).map((day) => (
                <Card key={day}>
                  <CardHeader className="flex-row items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Clock className="size-4 text-primary-600" aria-hidden="true" />
                      {formatDate(grouped[day][0].startAt)}
                    </CardTitle>
                    <Badge tone="neutral">
                      {grouped[day].length} slot{grouped[day].length === 1 ? "" : "s"}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <ul className="flex flex-col gap-3">
                      {grouped[day].map((slot) => (
                        <li
                          key={slot._id}
                          className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold">
                                {formatTime(slot.startAt)} – {formatTime(slot.endAt)}
                              </p>
                              <Badge tone={slotStatusTone[slot.status]}>
                                {slot.status === "AVAILABLE"
                                  ? "Available"
                                  : slot.status === "BOOKED"
                                    ? "Booked"
                                    : "Cancelled"}
                              </Badge>
                              <Badge tone={slot.mode === "ONLINE" ? "info" : "neutral"}>
                                {slot.mode === "ONLINE" ? (
                                  <Video className="size-3" aria-hidden="true" />
                                ) : null}
                                {slot.mode === "ONLINE" ? "Online" : "In-person"}
                              </Badge>
                            </div>
                            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                              <span>{formatFee(slot.fee)} consultation fee</span>
                              {slot.clinicId ? (
                                <span className="inline-flex items-center gap-1">
                                  <Building2 className="size-3" aria-hidden="true" />
                                  {clinicNameById.get(slot.clinicId) ?? "Affiliated clinic"}
                                </span>
                              ) : (
                                <span>Independent practice</span>
                              )}
                            </p>
                          </div>

                          <div className="flex shrink-0 gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => startEdit(slot)}
                              disabled={slot.status !== "AVAILABLE" || editingId === slot._id}
                            >
                              <Pencil className="size-3.5" aria-hidden="true" />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDeleteTarget(slot)}
                              disabled={slot.status === "BOOKED"}
                              className="text-danger-700 dark:text-danger-300"
                            >
                              <CalendarX2 className="size-3.5" aria-hidden="true" />
                              Remove
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this slot?"
        description={
          deleteTarget
            ? `${formatDate(deleteTarget.startAt)} · ${formatTime(deleteTarget.startAt)} – ${formatTime(deleteTarget.endAt)}. This cannot be undone.`
            : undefined
        }
        confirmLabel="Remove slot"
        tone="danger"
        isConfirming={isDeleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
      >
        <p className="text-sm text-muted-foreground">
          <Trash2 className="mr-1.5 inline size-4" aria-hidden="true" />
          Patients will no longer see this time as available.
        </p>
      </ConfirmDialog>
    </DashboardShell>
  );
}
