"use client";

import {
  Building2,
  Clock3,
  LifeBuoy,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { ClinicSummary } from "@/lib/api";
import { getMyClinic, saveMyClinic } from "@/lib/endpoints";
import { VERIFICATION_COPY } from "@/lib/roles";
import { useAuth } from "@/lib/session";
import { describeError, useAsyncData } from "@/lib/use-async-data";

interface ClinicForm {
  name: string;
  description: string;
  address: string;
  city: string;
  area: string;
  phone: string;
  email: string;
  hours: string;
  facilities: string;
}

const EMPTY_FORM: ClinicForm = {
  name: "",
  description: "",
  address: "",
  city: "",
  area: "",
  phone: "",
  email: "",
  hours: "",
  facilities: "",
};

function formFrom(clinic: ClinicSummary): ClinicForm {
  return {
    name: clinic.name,
    description: clinic.description,
    address: clinic.address,
    city: clinic.city,
    area: clinic.area ?? "",
    phone: clinic.phone,
    email: clinic.email ?? "",
    hours: clinic.hours ?? "",
    facilities: clinic.facilities.join(", "),
  };
}

function parseFacilities(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 12);
}

/**
 * Clinic workspace.
 *
 * Clinics own a public profile and an admin verification decision, but the
 * server denies clinical records and practitioner tools. The panel makes that
 * boundary explicit instead of exposing controls that would fail.
 */
export function ClinicAccountPanel() {
  const { toast } = useToast();
  const { refetch } = useAuth();

  const { data, error, isLoading, reload, setData } = useAsyncData<ClinicSummary | null>(
    getMyClinic,
    "clinic-profile",
  );

  const [form, setForm] = useState<ClinicForm | null>(null);
  const [seededFor, setSeededFor] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof ClinicForm, string>>>({});
  const [isSaving, setIsSaving] = useState(false);

  const marker = data?._id ?? "new";
  if (!isLoading && !error && form === null && seededFor !== marker) {
    setSeededFor(marker);
    setForm(data ? formFrom(data) : EMPTY_FORM);
  }

  function update<K extends keyof ClinicForm>(key: K, value: ClinicForm[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function validate(current: ClinicForm) {
    const next: Partial<Record<keyof ClinicForm, string>> = {};

    if (current.name.trim().length < 2) next.name = "Enter the clinic name.";
    if (current.description.trim().length < 20) {
      next.description = "Describe the clinic in at least 20 characters.";
    }
    if (current.address.trim().length < 5) next.address = "Enter the street address.";
    if (current.city.trim().length < 2) next.city = "Enter the city.";
    if (current.phone.trim().length < 5) next.phone = "Enter a contact number.";
    if (current.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(current.email.trim())) {
      next.email = "Enter a valid email address.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function save() {
    if (!form) return;
    if (!validate(form)) return;

    setIsSaving(true);
    try {
      const updated = await saveMyClinic({
        name: form.name.trim(),
        description: form.description.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        area: form.area.trim() || null,
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        hours: form.hours.trim() || null,
        facilities: parseFacilities(form.facilities),
      });
      setData(updated);
      setForm(formFrom(updated));
      void refetch();
      toast({
        tone: "success",
        title: data ? "Clinic profile updated" : "Clinic profile submitted",
        description:
          updated.verificationStatus === "PENDING"
            ? "An administrator will review the profile before it appears in the public clinic directory."
            : "Your changes are saved.",
      });
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not save the clinic profile",
        description: describeError(cause),
      });
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading && !data && !form) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <Skeleton className="h-28 rounded-lg" />
        <Skeleton className="h-96 rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon={Building2}
        title="Could not load your clinic profile"
        description={error}
        action={
          <Button variant="outline" onClick={reload}>
            Try again
          </Button>
        }
      />
    );
  }

  const verification = data ? VERIFICATION_COPY[data.verificationStatus] : null;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="size-4 text-primary-600" aria-hidden="true" />
                Clinic profile
              </CardTitle>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Name, location, contact details and facilities. Verified profiles appear in the public
                clinic directory.
              </p>
            </div>
            {verification ? <Badge tone={verification.tone}>{verification.label}</Badge> : null}
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          {verification ? (
            <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-muted p-4">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary-600"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-medium">Verification status</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {verification.description}
                </p>
                {data?.verificationNotes ? (
                  <p className="mt-2 rounded-md border border-warning-500/40 bg-warning-50 p-2.5 text-sm text-warning-700 dark:bg-warning-700/10 dark:text-warning-100">
                    <span className="font-semibold">Reviewer notes: </span>
                    {data.verificationNotes}
                  </p>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-4">
              <p className="text-sm font-medium">No clinic profile yet</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Complete the details below to submit your clinic for verification. Nothing is shown
                publicly until an administrator approves it.
              </p>
            </div>
          )}

          {form ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field
                label="Clinic name"
                htmlFor="clinic-name"
                required
                error={errors.name}
                className="sm:col-span-2"
              >
                <Input
                  id="clinic-name"
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  maxLength={120}
                  placeholder="e.g. Dhanmondi Family Health Centre"
                />
              </Field>

              <Field
                label="Description"
                htmlFor="clinic-description"
                required
                hint="At least 20 characters. Describe services, specialties and the setting."
                error={errors.description}
                className="sm:col-span-2"
              >
                <Textarea
                  id="clinic-description"
                  value={form.description}
                  onChange={(event) => update("description", event.target.value)}
                  aria-invalid={Boolean(errors.description)}
                  maxLength={1200}
                  placeholder="An outpatient clinic offering verified specialist consultations, diagnostics and follow-up care."
                />
              </Field>

              <Field
                label="Street address"
                htmlFor="clinic-address"
                required
                error={errors.address}
                className="sm:col-span-2"
              >
                <Input
                  id="clinic-address"
                  value={form.address}
                  onChange={(event) => update("address", event.target.value)}
                  aria-invalid={Boolean(errors.address)}
                  maxLength={200}
                  placeholder="House 12, Road 5"
                />
              </Field>

              <Field label="City" htmlFor="clinic-city" required error={errors.city}>
                <Input
                  id="clinic-city"
                  value={form.city}
                  onChange={(event) => update("city", event.target.value)}
                  aria-invalid={Boolean(errors.city)}
                  maxLength={80}
                  placeholder="Dhaka"
                />
              </Field>

              <Field label="Area" htmlFor="clinic-area" hint="Optional neighbourhood or zone.">
                <Input
                  id="clinic-area"
                  value={form.area}
                  onChange={(event) => update("area", event.target.value)}
                  maxLength={80}
                  placeholder="Dhanmondi"
                />
              </Field>

              <Field label="Contact phone" htmlFor="clinic-phone" required error={errors.phone}>
                <Input
                  id="clinic-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  aria-invalid={Boolean(errors.phone)}
                  maxLength={32}
                  placeholder="+8801711000000"
                />
              </Field>

              <Field
                label="Contact email"
                htmlFor="clinic-email"
                hint="Optional public email address."
                error={errors.email}
              >
                <Input
                  id="clinic-email"
                  type="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  maxLength={160}
                  placeholder="frontdesk@clinic.example"
                />
              </Field>

              <Field
                label="Opening hours"
                htmlFor="clinic-hours"
                hint="Optional, for example “Sat–Thu, 9:00–21:00”."
                className="sm:col-span-2"
              >
                <Input
                  id="clinic-hours"
                  value={form.hours}
                  onChange={(event) => update("hours", event.target.value)}
                  maxLength={120}
                  placeholder="Sat–Thu, 9:00–21:00"
                />
              </Field>

              <Field
                label="Facilities"
                htmlFor="clinic-facilities"
                hint="Separate with commas. Up to 12, for example ECG, Pharmacy, Laboratory."
                className="sm:col-span-2"
              >
                <Input
                  id="clinic-facilities"
                  value={form.facilities}
                  onChange={(event) => update("facilities", event.target.value)}
                  placeholder="ECG, Pharmacy, Laboratory"
                />
              </Field>

              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <Button onClick={() => void save()} disabled={isSaving}>
                  <Save className="size-4" aria-hidden="true" />
                  {isSaving ? "Saving…" : data ? "Save changes" : "Submit for verification"}
                </Button>
                {data ? (
                  <Link
                    href={`/clinics/${data._id}`}
                    className={buttonClasses({ variant: "outline", size: "md" })}
                    aria-disabled={data.verificationStatus !== "VERIFIED"}
                    tabIndex={data.verificationStatus === "VERIFIED" ? undefined : -1}
                    onClick={(event) => {
                      if (data.verificationStatus !== "VERIFIED") event.preventDefault();
                    }}
                  >
                    View public profile
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Clinic capabilities and limits</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ul className="grid grid-cols-1 gap-3 text-sm text-muted-foreground sm:grid-cols-2">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
              Your verified clinic appears in the public directory with its address and facilities.
            </li>
            <li className="flex items-start gap-2.5">
              <Clock3 className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
              Update the profile at any time; a rejected profile returns to review when resubmitted.
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
              Contact details are shown publicly once the profile is verified.
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
              Patient clinical records, prescriptions and practitioner tools stay restricted to doctors.
            </li>
          </ul>

          <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-muted p-4">
            <Stethoscope className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              To affiliate a practitioner, they select your clinic on their professional profile. Only
              verified practitioners with an active account are listed on your public page.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/settings" className={buttonClasses({ size: "md" })}>
              Account settings
            </Link>
            <Link
              href="/contact"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <LifeBuoy className="size-4" aria-hidden="true" />
              Contact support
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
