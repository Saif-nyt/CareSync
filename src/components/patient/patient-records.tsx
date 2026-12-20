"use client";

import {
  Activity,
  FileHeart,
  FileText,
  Pencil,
  Pill,
  Plus,
  Save,
  Stethoscope,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { AttachmentDownloads } from "@/components/records/attachment-downloads";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import type {
  ClinicalRecord,
  PatientMedicalProfile,
  Prescription,
  SymptomLog,
} from "@/lib/api";
import {
  addSymptom,
  getMyMedicalProfile,
  getMyRecords,
  listMySymptoms,
  saveMyMedicalProfile,
} from "@/lib/endpoints";
import { formatDate, formatDateTime } from "@/lib/format";
import { describeError, useAsyncData } from "@/lib/use-async-data";

interface RecordsData {
  profile: PatientMedicalProfile | null;
  symptoms: SymptomLog[];
  records: { records: ClinicalRecord[]; prescriptions: Prescription[] };
}

interface ProfileDraft {
  bloodGroup: string;
  allergies: string;
  conditions: string;
  medications: string;
  emergencyContact: string;
}

const bloodGroups = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const severityTone = {
  MILD: "success",
  MODERATE: "warning",
  SEVERE: "danger",
} as const;

function draftFrom(profile: PatientMedicalProfile | null): ProfileDraft {
  return {
    bloodGroup: profile?.bloodGroup ?? "",
    allergies: (profile?.allergies ?? []).join(", "),
    conditions: (profile?.conditions ?? []).join(", "),
    medications: (profile?.medications ?? []).join(", "),
    emergencyContact: profile?.emergencyContact ?? "",
  };
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function PatientRecords() {
  const { toast } = useToast();
  const { data, error, isLoading, reload, setData } = useAsyncData<RecordsData>(
    async () => {
      const [profile, symptoms, records] = await Promise.all([
        getMyMedicalProfile(),
        listMySymptoms(),
        getMyRecords(),
      ]);
      return { profile, symptoms: symptoms.items, records };
    },
    "patient-records",
  );

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(draftFrom(null));
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [symptomText, setSymptomText] = useState("");
  const [severity, setSeverity] = useState<"MILD" | "MODERATE" | "SEVERE">("MILD");
  const [symptomNotes, setSymptomNotes] = useState("");
  const [symptomError, setSymptomError] = useState<string | null>(null);
  const [isAddingSymptom, setIsAddingSymptom] = useState(false);

  function startEditing() {
    setDraft(draftFrom(data?.profile ?? null));
    setProfileError(null);
    setIsEditing(true);
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;

    const payload = {
      bloodGroup: draft.bloodGroup || null,
      allergies: splitList(draft.allergies),
      conditions: splitList(draft.conditions),
      medications: splitList(draft.medications),
      emergencyContact: draft.emergencyContact.trim() || null,
    };

    if (payload.allergies.length > 30 || payload.conditions.length > 30 || payload.medications.length > 30) {
      setProfileError("Please keep each list to 30 items or fewer.");
      return;
    }

    setIsSavingProfile(true);
    setProfileError(null);
    try {
      const saved = await saveMyMedicalProfile(payload);
      setData((current) => (current ? { ...current, profile: saved } : current));
      setIsEditing(false);
      toast({ tone: "success", title: "Medical profile saved" });
    } catch (cause) {
      const message = describeError(cause);
      setProfileError(message);
      toast({ tone: "error", title: "Could not save your medical profile", description: message });
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function submitSymptom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;

    if (symptomText.trim().length < 5) {
      setSymptomError("Describe the symptom in at least 5 characters.");
      return;
    }

    setIsAddingSymptom(true);
    setSymptomError(null);
    try {
      const created = await addSymptom({
        symptoms: symptomText.trim(),
        severity,
        notes: symptomNotes.trim() || undefined,
      });
      setData((current) =>
        current ? { ...current, symptoms: [created, ...current.symptoms] } : current,
      );
      setSymptomText("");
      setSymptomNotes("");
      setSeverity("MILD");
      toast({ tone: "success", title: "Symptom recorded" });
    } catch (cause) {
      const message = describeError(cause);
      setSymptomError(message);
      toast({ tone: "error", title: "Could not record the symptom", description: message });
    } finally {
      setIsAddingSymptom(false);
    }
  }

  const profile = data?.profile ?? null;

  return (
    <DashboardShell
      workspace="patient"
      title="Medical record"
      description="Your medical profile, symptom history, consultation notes and prescriptions. This information is visible only to you and your treating practitioners."
    >
      {isLoading && !data ? (
        <LoadingPanel rows={4} />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : data ? (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileHeart className="size-4 text-primary-600" aria-hidden="true" />
                  Medical profile
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Shared with practitioners so they know your background before a consultation.
                </p>
              </div>
              {!isEditing ? (
                <Button variant="outline" size="sm" onClick={startEditing}>
                  {profile ? (
                    <>
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Edit
                    </>
                  ) : (
                    <>
                      <Plus className="size-3.5" aria-hidden="true" />
                      Add profile
                    </>
                  )}
                </Button>
              ) : null}
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <form onSubmit={saveProfile} noValidate className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Blood group" htmlFor="record-blood-group">
                      <Select
                        id="record-blood-group"
                        value={draft.bloodGroup}
                        onChange={(event) => setDraft({ ...draft, bloodGroup: event.target.value })}
                      >
                        {bloodGroups.map((group) => (
                          <option key={group || "unknown"} value={group}>
                            {group || "Not known"}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Emergency contact" htmlFor="record-emergency">
                      <Input
                        id="record-emergency"
                        value={draft.emergencyContact}
                        onChange={(event) =>
                          setDraft({ ...draft, emergencyContact: event.target.value })
                        }
                        placeholder="Name and phone number"
                      />
                    </Field>
                  </div>

                  <Field
                    label="Allergies"
                    htmlFor="record-allergies"
                    hint="Separate multiple entries with commas."
                  >
                    <Input
                      id="record-allergies"
                      value={draft.allergies}
                      onChange={(event) => setDraft({ ...draft, allergies: event.target.value })}
                      placeholder="e.g. Penicillin, Peanuts"
                    />
                  </Field>

                  <Field
                    label="Ongoing conditions"
                    htmlFor="record-conditions"
                    hint="Separate multiple entries with commas."
                  >
                    <Input
                      id="record-conditions"
                      value={draft.conditions}
                      onChange={(event) => setDraft({ ...draft, conditions: event.target.value })}
                      placeholder="e.g. Hypertension, Type 2 diabetes"
                    />
                  </Field>

                  <Field
                    label="Current medications"
                    htmlFor="record-medications"
                    hint="Separate multiple entries with commas."
                  >
                    <Input
                      id="record-medications"
                      value={draft.medications}
                      onChange={(event) => setDraft({ ...draft, medications: event.target.value })}
                      placeholder="e.g. Amlodipine 5mg"
                    />
                  </Field>

                  {profileError ? (
                    <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
                      {profileError}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={isSavingProfile}>
                      <Save className="size-4" aria-hidden="true" />
                      {isSavingProfile ? "Saving…" : "Save profile"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsEditing(false);
                        setProfileError(null);
                      }}
                      disabled={isSavingProfile}
                    >
                      <X className="size-4" aria-hidden="true" />
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-md bg-surface-muted p-4">
                    <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Blood group
                    </dt>
                    <dd className="mt-1.5 text-sm font-medium">{profile?.bloodGroup || "Not recorded"}</dd>
                  </div>
                  <div className="rounded-md bg-surface-muted p-4">
                    <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Emergency contact
                    </dt>
                    <dd className="mt-1.5 text-sm font-medium">
                      {profile?.emergencyContact || "Not recorded"}
                    </dd>
                  </div>
                  <div className="rounded-md bg-surface-muted p-4">
                    <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Allergies
                    </dt>
                    <dd className="mt-2 flex flex-wrap gap-1.5">
                      {profile && profile.allergies.length > 0 ? (
                        profile.allergies.map((item) => (
                          <Badge key={item} tone="danger">
                            {item}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">None recorded</span>
                      )}
                    </dd>
                  </div>
                  <div className="rounded-md bg-surface-muted p-4">
                    <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Ongoing conditions
                    </dt>
                    <dd className="mt-2 flex flex-wrap gap-1.5">
                      {profile && profile.conditions.length > 0 ? (
                        profile.conditions.map((item) => (
                          <Badge key={item} tone="warning">
                            {item}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">None recorded</span>
                      )}
                    </dd>
                  </div>
                  <div className="rounded-md bg-surface-muted p-4 sm:col-span-2">
                    <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Current medications
                    </dt>
                    <dd className="mt-2 flex flex-wrap gap-1.5">
                      {profile && profile.medications.length > 0 ? (
                        profile.medications.map((item) => (
                          <Badge key={item} tone="info">
                            {item}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">None recorded</span>
                      )}
                    </dd>
                  </div>
                </dl>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="size-4 text-primary-600" aria-hidden="true" />
                Symptom journal
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Keep a simple log of symptoms to discuss with your practitioner.
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <form onSubmit={submitSymptom} noValidate className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-surface-muted p-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
                <div className="flex flex-col gap-4 sm:col-span-2">
                  <Field
                    label="Symptom"
                    htmlFor="symptom-text"
                    required
                    error={symptomError ?? undefined}
                  >
                    <Input
                      id="symptom-text"
                      value={symptomText}
                      onChange={(event) => {
                        setSymptomText(event.target.value);
                        setSymptomError(null);
                      }}
                      aria-invalid={Boolean(symptomError)}
                      placeholder="e.g. Headache after screen work"
                    />
                  </Field>
                </div>
                <Field label="Severity" htmlFor="symptom-severity">
                  <Select
                    id="symptom-severity"
                    value={severity}
                    onChange={(event) =>
                      setSeverity(event.target.value as "MILD" | "MODERATE" | "SEVERE")
                    }
                  >
                    <option value="MILD">Mild</option>
                    <option value="MODERATE">Moderate</option>
                    <option value="SEVERE">Severe</option>
                  </Select>
                </Field>
                <div className="flex items-end">
                  <Button type="submit" disabled={isAddingSymptom} className="w-full">
                    <Plus className="size-4" aria-hidden="true" />
                    {isAddingSymptom ? "Adding…" : "Add symptom"}
                  </Button>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Notes (optional)" htmlFor="symptom-notes">
                    <Textarea
                      id="symptom-notes"
                      value={symptomNotes}
                      onChange={(event) => setSymptomNotes(event.target.value)}
                      placeholder="When it started, what makes it better or worse…"
                    />
                  </Field>
                </div>
              </form>

              {data.symptoms.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-strong p-5 text-sm text-muted-foreground">
                  No symptoms logged yet.
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {data.symptoms.map((log) => (
                    <li key={log._id} className="rounded-lg border border-border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">{log.symptoms}</p>
                        <div className="flex items-center gap-2">
                          <Badge tone={severityTone[log.severity]}>{log.severity}</Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(log.recordedAt)}
                          </span>
                        </div>
                      </div>
                      {log.notes ? (
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{log.notes}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Stethoscope className="size-4 text-primary-600" aria-hidden="true" />
                  Consultation notes
                </CardTitle>
              </CardHeader>
              <CardContent>
                {data.records.records.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border-strong p-5 text-sm text-muted-foreground">
                    No consultation notes yet. They appear after a completed consultation.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-4">
                    {data.records.records.map((record) => (
                      <li key={record._id} className="rounded-lg border border-border p-4">
                        <p className="text-sm font-semibold">Diagnosis: {record.diagnosis}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {record.doctorName} · {formatDate(record.createdAt)}
                        </p>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                          {record.notes}
                        </p>
                        {record.followUp ? (
                          <p className="mt-2 text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">Follow-up: </span>
                            {record.followUp}
                          </p>
                        ) : null}
                        <AttachmentDownloads attachments={record.attachments} />
                        <Link
                          href={`/dashboard/patient/appointments/${record.appointmentId}`}
                          className="mt-3 inline-flex min-h-11 items-center text-xs font-semibold text-primary-700 underline-offset-4 hover:underline xl:min-h-0 dark:text-primary-400"
                        >
                          View appointment
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-4">
                  <Link
                    href="/dashboard/patient/appointments"
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                  >
                    <FileText className="size-4" aria-hidden="true" />
                    All appointments
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Pill className="size-4 text-primary-600" aria-hidden="true" />
                  Prescriptions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {data.records.prescriptions.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border-strong p-5 text-sm text-muted-foreground">
                    No prescriptions yet. They appear after your practitioner issues one.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-4">
                    {data.records.prescriptions.map((prescription) => (
                      <li key={prescription._id} className="rounded-lg border border-border p-4">
                        <p className="text-sm font-semibold">{prescription.doctorName}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Issued {formatDateTime(prescription.createdAt)}
                        </p>
                        <ul className="mt-3 flex flex-col gap-2">
                          {prescription.items.map((item, index) => (
                            <li key={index} className="rounded-md bg-surface-muted p-3 text-sm">
                              <p className="font-medium">{item.medicine}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {item.dosage} · {item.duration}
                                {item.instructions ? ` · ${item.instructions}` : ""}
                              </p>
                            </li>
                          ))}
                        </ul>
                        {prescription.advice ? (
                          <p className="mt-3 text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">Advice: </span>
                            {prescription.advice}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
