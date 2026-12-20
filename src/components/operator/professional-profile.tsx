"use client";

import {
  BadgeCheck,
  ExternalLink,
  FileUp,
  Loader2,
  Pencil,
  Save,
  ShieldAlert,
  Stethoscope,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import type { ConsultationMode, Department, DoctorDetail } from "@/lib/api";
import {
  addCredential,
  getDepartments,
  getMyDoctorProfile,
  saveMyDoctorProfile,
} from "@/lib/endpoints";
import { formatFee } from "@/lib/format";
import { VERIFICATION_COPY } from "@/lib/roles";
import { useAuth } from "@/lib/session";
import { describeError, useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

interface ProfileData {
  profile: DoctorDetail | null;
  departments: Department[];
}

interface ProfileDraft {
  headline: string;
  departmentSlug: string;
  specialty: string;
  qualifications: string;
  registrationNumber: string;
  experienceYears: string;
  consultationFee: string;
  bio: string;
  city: string;
  area: string;
  modes: ConsultationMode[];
  languages: string;
}

const emptyDraft: ProfileDraft = {
  headline: "",
  departmentSlug: "",
  specialty: "",
  qualifications: "",
  registrationNumber: "",
  experienceYears: "1",
  consultationFee: "800",
  bio: "",
  city: "",
  area: "",
  modes: ["ONLINE", "IN_PERSON"],
  languages: "Bangla, English",
};

function draftFrom(profile: DoctorDetail): ProfileDraft {
  return {
    headline: profile.headline,
    departmentSlug: profile.departmentSlug,
    specialty: profile.specialty,
    qualifications: profile.qualifications.join(", "),
    registrationNumber: profile.registrationNumber ?? "",
    experienceYears: String(profile.experienceYears),
    consultationFee: String(profile.consultationFee),
    bio: profile.bio,
    city: profile.city,
    area: profile.area,
    modes: profile.modes,
    languages: profile.languages.join(", "),
  };
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function ProfessionalProfile() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { data, error, isLoading, reload, setData } = useAsyncData<ProfileData>(
    async () => {
      const [profile, departments] = await Promise.all([getMyDoctorProfile(), getDepartments()]);
      return { profile, departments: departments.items };
    },
    "operator-professional-profile",
  );

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [credentialLabel, setCredentialLabel] = useState("");
  const [credentialUrl, setCredentialUrl] = useState("");
  const [credentialError, setCredentialError] = useState<string | null>(null);
  const [isAddingCredential, setIsAddingCredential] = useState(false);

  const profile = data?.profile ?? null;
  const departments = data?.departments ?? [];
  const showForm = isEditing || !profile;

  function startEditing() {
    setDraft(profile ? draftFrom(profile) : { ...emptyDraft, departmentSlug: departments[0]?.slug ?? "" });
    setFieldErrors({});
    setFormError(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setFieldErrors({});
    setFormError(null);
  }

  function toggleMode(mode: ConsultationMode) {
    setDraft((current) => ({
      ...current,
      modes: current.modes.includes(mode)
        ? current.modes.filter((item) => item !== mode)
        : [...current.modes, mode],
    }));
  }

  function validateDraft(): Record<string, string> {
    const errors: Record<string, string> = {};
    const qualifications = splitList(draft.qualifications);
    const languages = splitList(draft.languages);
    const years = Number(draft.experienceYears);
    const fee = Number(draft.consultationFee);

    if (draft.headline.trim().length < 3) errors.headline = "Enter a short professional headline.";
    if (!draft.departmentSlug) errors.departmentSlug = "Choose a department.";
    if (draft.specialty.trim().length < 2) errors.specialty = "Enter your specialty.";
    if (qualifications.length < 1) errors.qualifications = "Add at least one qualification.";
    if (draft.registrationNumber.trim().length < 3) {
      errors.registrationNumber = "Enter your medical registration number.";
    }
    if (!Number.isInteger(years) || years < 0 || years > 70) {
      errors.experienceYears = "Enter years of experience between 0 and 70.";
    }
    if (!Number.isFinite(fee) || fee < 0 || fee > 100000) {
      errors.consultationFee = "Enter a consultation fee between 0 and 100,000.";
    }
    if (draft.bio.trim().length < 20) errors.bio = "Write a bio of at least 20 characters.";
    if (draft.city.trim().length < 2) errors.city = "Enter your city.";
    if (draft.area.trim().length < 2) errors.area = "Enter your area.";
    if (draft.modes.length === 0) errors.modes = "Choose at least one consultation mode.";
    if (languages.length < 1) errors.languages = "Add at least one language.";
    if (languages.length > 6) errors.languages = "Add at most 6 languages.";
    if (qualifications.length > 10) errors.qualifications = "Add at most 10 qualifications.";

    return errors;
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateDraft();
    setFieldErrors(errors);
    setFormError(null);

    if (Object.keys(errors).length > 0) {
      setFormError("Please correct the highlighted fields.");
      return;
    }

    setIsSaving(true);
    try {
      const saved = await saveMyDoctorProfile({
        headline: draft.headline.trim(),
        departmentSlug: draft.departmentSlug,
        specialty: draft.specialty.trim(),
        qualifications: splitList(draft.qualifications),
        registrationNumber: draft.registrationNumber.trim(),
        experienceYears: Number(draft.experienceYears),
        consultationFee: Number(draft.consultationFee),
        bio: draft.bio.trim(),
        city: draft.city.trim(),
        area: draft.area.trim(),
        modes: draft.modes,
        languages: splitList(draft.languages),
      });
      setData((current) =>
        current ? { ...current, profile: saved } : { profile: saved, departments },
      );
      setIsEditing(false);
      toast({
        tone: "success",
        title: "Professional profile saved",
        description:
          saved.verificationStatus === "VERIFIED"
            ? "Your public listing is up to date."
            : "Your profile is visible to administrators for credential review.",
      });
    } catch (cause) {
      const message = describeError(cause);
      setFormError(message);
      toast({ tone: "error", title: "Could not save your profile", description: message });
    } finally {
      setIsSaving(false);
    }
  }

  async function submitCredential(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const label = credentialLabel.trim();
    const url = credentialUrl.trim();

    if (label.length < 2) {
      setCredentialError("Give the credential a short label, e.g. MBBS certificate.");
      return;
    }
    if (!isHttpUrl(url)) {
      setCredentialError("Enter a valid http(s) link to the document.");
      return;
    }

    setIsAddingCredential(true);
    setCredentialError(null);
    try {
      const updated = await addCredential({ label, url });
      setData((current) => (current ? { ...current, profile: updated } : current));
      setCredentialLabel("");
      setCredentialUrl("");
      toast({ tone: "success", title: "Credential added", description: "It is now available for review." });
    } catch (cause) {
      const message = describeError(cause);
      setCredentialError(message);
      toast({ tone: "error", title: "Could not add the credential", description: message });
    } finally {
      setIsAddingCredential(false);
    }
  }

  if (isLoading && !data) {
    return <LoadingPanel rows={3} />;
  }

  if (error && !data) {
    return <ErrorPanel message={error} onRetry={reload} />;
  }

  if (!data) return null;

  const verificationStatus = profile?.verificationStatus ?? user?.verificationStatus ?? "PENDING";
  const verificationCopy = VERIFICATION_COPY[verificationStatus];
  const credentials = profile?.credentials ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div
        className={cn(
          "rounded-lg border p-5",
          verificationStatus === "VERIFIED"
            ? "border-success-500/40 bg-success-50 dark:bg-success-700/10"
            : verificationStatus === "REJECTED"
              ? "border-danger-500/40 bg-danger-50 dark:bg-danger-700/10"
              : "border-warning-500/40 bg-warning-50 dark:bg-warning-700/10",
        )}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            {verificationStatus === "VERIFIED" ? (
              <BadgeCheck className="mt-0.5 size-5 shrink-0 text-success-700" aria-hidden="true" />
            ) : (
              <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden="true" />
            )}
            <div>
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {verificationCopy.label}
                <Badge tone={verificationCopy.tone}>{verificationStatus}</Badge>
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {verificationCopy.description}
              </p>
              {profile?.verificationNotes ? (
                <p className="mt-2 rounded-md bg-surface/70 p-3 text-sm">
                  <span className="font-medium">Reviewer notes: </span>
                  {profile.verificationNotes}
                </p>
              ) : null}
              {verificationStatus === "VERIFIED" && profile ? (
                <Link
                  href={`/specialists/${profile._id}`}
                  className="mt-2 inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary-700 underline-offset-4 hover:underline xl:min-h-0 dark:text-primary-400"
                >
                  View public listing
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="size-4 text-primary-600" aria-hidden="true" />
              Professional profile
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Qualifications, registration number, specialties and consultation details shown to
              patients after verification.
            </p>
          </div>
          {!showForm ? (
            <Button variant="outline" size="sm" onClick={startEditing}>
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          {showForm ? (
            <form onSubmit={saveProfile} noValidate className="flex flex-col gap-5">
              {!profile ? (
                <p className="rounded-md border border-dashed border-border-strong bg-surface-muted p-4 text-sm text-muted-foreground">
                  Complete this profile to join the credential review queue. Patients cannot find you
                  in search or book a slot until an administrator verifies your credentials.
                </p>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Headline" htmlFor="doctor-headline" required error={fieldErrors.headline}>
                  <Input
                    id="doctor-headline"
                    value={draft.headline}
                    onChange={(event) => setDraft({ ...draft, headline: event.target.value })}
                    aria-invalid={Boolean(fieldErrors.headline)}
                    placeholder="e.g. Consultant cardiologist, 12 years experience"
                  />
                </Field>
                <Field
                  label="Specialty"
                  htmlFor="doctor-specialty"
                  required
                  error={fieldErrors.specialty}
                >
                  <Input
                    id="doctor-specialty"
                    value={draft.specialty}
                    onChange={(event) => setDraft({ ...draft, specialty: event.target.value })}
                    aria-invalid={Boolean(fieldErrors.specialty)}
                    placeholder="e.g. Interventional cardiology"
                  />
                </Field>
                <Field
                  label="Department"
                  htmlFor="doctor-department"
                  required
                  error={fieldErrors.departmentSlug}
                >
                  <Select
                    id="doctor-department"
                    value={draft.departmentSlug}
                    onChange={(event) => setDraft({ ...draft, departmentSlug: event.target.value })}
                    aria-invalid={Boolean(fieldErrors.departmentSlug)}
                  >
                    <option value="">Select a department</option>
                    {departments.map((department) => (
                      <option key={department.slug} value={department.slug}>
                        {department.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Medical registration number"
                  htmlFor="doctor-registration"
                  required
                  error={fieldErrors.registrationNumber}
                  hint="Changing this returns your profile to review."
                >
                  <Input
                    id="doctor-registration"
                    value={draft.registrationNumber}
                    onChange={(event) =>
                      setDraft({ ...draft, registrationNumber: event.target.value })
                    }
                    aria-invalid={Boolean(fieldErrors.registrationNumber)}
                    placeholder="e.g. BMDC-12345"
                  />
                </Field>
              </div>

              <Field
                label="Qualifications"
                htmlFor="doctor-qualifications"
                required
                error={fieldErrors.qualifications}
                hint="Separate with commas, e.g. MBBS, FCPS (Cardiology)."
              >
                <Input
                  id="doctor-qualifications"
                  value={draft.qualifications}
                  onChange={(event) => setDraft({ ...draft, qualifications: event.target.value })}
                  aria-invalid={Boolean(fieldErrors.qualifications)}
                />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="Years of experience"
                  htmlFor="doctor-experience"
                  required
                  error={fieldErrors.experienceYears}
                >
                  <Input
                    id="doctor-experience"
                    type="number"
                    min={0}
                    max={70}
                    value={draft.experienceYears}
                    onChange={(event) => setDraft({ ...draft, experienceYears: event.target.value })}
                    aria-invalid={Boolean(fieldErrors.experienceYears)}
                  />
                </Field>
                <Field
                  label="Consultation fee (BDT)"
                  htmlFor="doctor-fee"
                  required
                  error={fieldErrors.consultationFee}
                >
                  <Input
                    id="doctor-fee"
                    type="number"
                    min={0}
                    max={100000}
                    value={draft.consultationFee}
                    onChange={(event) => setDraft({ ...draft, consultationFee: event.target.value })}
                    aria-invalid={Boolean(fieldErrors.consultationFee)}
                  />
                </Field>
                <Field label="City" htmlFor="doctor-city" required error={fieldErrors.city}>
                  <Input
                    id="doctor-city"
                    value={draft.city}
                    onChange={(event) => setDraft({ ...draft, city: event.target.value })}
                    aria-invalid={Boolean(fieldErrors.city)}
                    placeholder="e.g. Dhaka"
                  />
                </Field>
                <Field label="Area" htmlFor="doctor-area" required error={fieldErrors.area}>
                  <Input
                    id="doctor-area"
                    value={draft.area}
                    onChange={(event) => setDraft({ ...draft, area: event.target.value })}
                    aria-invalid={Boolean(fieldErrors.area)}
                    placeholder="e.g. Dhanmondi"
                  />
                </Field>
              </div>

              <div>
                <p className="text-sm font-medium">Consultation modes</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  {(["ONLINE", "IN_PERSON"] as const).map((mode) => (
                    <label
                      key={mode}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-surface px-3 py-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={draft.modes.includes(mode)}
                        onChange={() => toggleMode(mode)}
                        className="size-4 accent-primary-600"
                      />
                      {mode === "ONLINE" ? "Online video" : "In-person"}
                    </label>
                  ))}
                </div>
                {fieldErrors.modes ? (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-danger-600">
                    {fieldErrors.modes}
                  </p>
                ) : null}
              </div>

              <Field
                label="Languages"
                htmlFor="doctor-languages"
                required
                error={fieldErrors.languages}
                hint="Separate with commas, e.g. Bangla, English."
              >
                <Input
                  id="doctor-languages"
                  value={draft.languages}
                  onChange={(event) => setDraft({ ...draft, languages: event.target.value })}
                  aria-invalid={Boolean(fieldErrors.languages)}
                />
              </Field>

              <Field label="Bio" htmlFor="doctor-bio" required error={fieldErrors.bio}>
                <Textarea
                  id="doctor-bio"
                  value={draft.bio}
                  onChange={(event) => setDraft({ ...draft, bio: event.target.value })}
                  aria-invalid={Boolean(fieldErrors.bio)}
                  placeholder="Describe your practice, interests and approach to patient care."
                />
              </Field>

              {formError ? (
                <p role="alert" className="text-sm font-medium text-danger-700 dark:text-danger-300">
                  {formError}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="size-4" aria-hidden="true" />
                  )}
                  {isSaving ? "Saving…" : profile ? "Save changes" : "Create professional profile"}
                </Button>
                {profile ? (
                  <Button variant="outline" onClick={cancelEditing} disabled={isSaving}>
                    <X className="size-4" aria-hidden="true" />
                    Cancel
                  </Button>
                ) : null}
              </div>
            </form>
          ) : profile ? (
            <div className="flex flex-col gap-5">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-md bg-surface-muted p-4">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Headline
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">{profile.headline}</dd>
                </div>
                <div className="rounded-md bg-surface-muted p-4">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Department
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">
                    {departments.find((item) => item.slug === profile.departmentSlug)?.name ??
                      profile.departmentSlug}
                  </dd>
                </div>
                <div className="rounded-md bg-surface-muted p-4">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Specialty
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">{profile.specialty}</dd>
                </div>
                <div className="rounded-md bg-surface-muted p-4">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Registration number
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">{profile.registrationNumber}</dd>
                </div>
                <div className="rounded-md bg-surface-muted p-4">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Experience
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">{profile.experienceYears} years</dd>
                </div>
                <div className="rounded-md bg-surface-muted p-4">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Consultation fee
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">{formatFee(profile.consultationFee)}</dd>
                </div>
                <div className="rounded-md bg-surface-muted p-4">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Location
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">
                    {profile.area}, {profile.city}
                  </dd>
                </div>
                <div className="rounded-md bg-surface-muted p-4">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Modes &amp; languages
                  </dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {profile.modes.map((mode) => (
                      <Badge key={mode} tone={mode === "ONLINE" ? "info" : "neutral"}>
                        {mode === "ONLINE" ? "Online" : "In-person"}
                      </Badge>
                    ))}
                    {profile.languages.map((language) => (
                      <Badge key={language} tone="primary">
                        {language}
                      </Badge>
                    ))}
                  </dd>
                </div>
                <div className="rounded-md bg-surface-muted p-4 sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Qualifications
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium">
                    {profile.qualifications.join(", ")}
                  </dd>
                </div>
                <div className="rounded-md bg-surface-muted p-4 sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Bio
                  </dt>
                  <dd className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {profile.bio}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {profile ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileUp className="size-4 text-primary-600" aria-hidden="true" />
              Credentials for review
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Share links to your medical degree, licence and board certificates. Only administrators
              reviewing your application can see these; they are hidden from your public profile.
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {credentials.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-5 text-sm text-muted-foreground">
                No credentials uploaded yet. Add at least your medical degree and registration
                certificate.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {credentials.map((credential, index) => (
                  <li
                    key={`${credential.label}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm"
                  >
                    <span className="font-medium">{credential.label}</span>
                    <a
                      href={credential.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary-700 underline-offset-4 hover:underline xl:min-h-0 dark:text-primary-400"
                    >
                      Open document
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}

            <form
              onSubmit={submitCredential}
              noValidate
              className="flex flex-col gap-4 rounded-lg border border-border bg-surface-muted p-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Credential label" htmlFor="credential-label" required>
                  <Input
                    id="credential-label"
                    value={credentialLabel}
                    onChange={(event) => {
                      setCredentialLabel(event.target.value);
                      setCredentialError(null);
                    }}
                    placeholder="e.g. MBBS certificate"
                  />
                </Field>
                <Field label="Document link" htmlFor="credential-url" required>
                  <Input
                    id="credential-url"
                    type="url"
                    value={credentialUrl}
                    onChange={(event) => {
                      setCredentialUrl(event.target.value);
                      setCredentialError(null);
                    }}
                    placeholder="https://…"
                  />
                </Field>
              </div>
              {credentialError ? (
                <p role="alert" className="text-sm font-medium text-danger-700 dark:text-danger-300">
                  {credentialError}
                </p>
              ) : null}
              <div>
                <Button type="submit" variant="outline" disabled={isAddingCredential}>
                  {isAddingCredential ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileUp className="size-4" aria-hidden="true" />
                  )}
                  {isAddingCredential ? "Adding…" : "Add credential"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Link
          href="/dashboard/operator/schedule"
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          Manage availability
        </Link>
        <Link
          href="/dashboard/operator"
          className={buttonClasses({ variant: "ghost", size: "sm" })}
        >
          Back to overview
        </Link>
      </div>
    </div>
  );
}
