"use client";

import { Camera, Loader2, Save, UserRound } from "lucide-react";
import { useRef, useState } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { useToast } from "@/components/providers/toast-provider";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, type AccountProfile } from "@/lib/api";
import { getMyProfile, updateProfile, uploadAvatar } from "@/lib/endpoints";
import { PROVIDER_TYPE_LABELS, ROLE_LABELS, VERIFICATION_COPY, toProviderType, toRole, toVerificationStatus } from "@/lib/roles";
import { describeError, useAsyncData } from "@/lib/use-async-data";

interface ProfileForm {
  name: string;
  phone: string;
  bio: string;
  image: string | null;
}

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The image could not be read."));
    reader.readAsDataURL(file);
  });
}

function formFrom(profile: AccountProfile): ProfileForm {
  return {
    name: profile.name ?? "",
    phone: profile.phone ?? "",
    bio: profile.bio ?? "",
    image: profile.image ?? null,
  };
}

export function ProfileSettings() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: profile, error, isLoading, reload, setData } = useAsyncData<AccountProfile>(
    getMyProfile,
    "profile",
  );

  const [form, setForm] = useState<ProfileForm | null>(null);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; bio?: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Seed the editable form once the profile arrives.
  const [seededFor, setSeededFor] = useState<string | null>(null);
  if (profile && seededFor !== profile.id) {
    setSeededFor(profile.id);
    setForm(formFrom(profile));
  }

  function update<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function onPickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ tone: "warning", title: "That file is not an image", description: "Choose a PNG, JPG or WebP image." });
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast({ tone: "warning", title: "Image is too large", description: "Choose an image smaller than 2 MB." });
      return;
    }

    setIsUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const { url } = await uploadAvatar(dataUrl);
      setForm((current) => (current ? { ...current, image: url } : current));
      setData((current) => (current ? { ...current, image: url } : current));
      toast({ tone: "success", title: "Profile photo updated" });
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not upload your photo",
        description:
          cause instanceof ApiError
            ? cause.message
            : "The image could not be uploaded. Please try again.",
      });
    } finally {
      setIsUploading(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !profile) return;

    const nextErrors: typeof errors = {};
    if (form.name.trim().length < 2) nextErrors.name = "Enter your full name.";
    if (form.phone.trim().length > 32) nextErrors.phone = "Keep the phone number under 32 characters.";
    if (form.bio.trim().length > 500) nextErrors.bio = "Keep your bio under 500 characters.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast({ tone: "warning", title: "Please check the highlighted fields" });
      return;
    }

    setIsSaving(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        bio: form.bio.trim() || null,
      });
      setData((current) =>
        current
          ? {
              ...current,
              name: form.name.trim(),
              phone: form.phone.trim() || null,
              bio: form.bio.trim() || null,
            }
          : current,
      );
      toast({ tone: "success", title: "Profile saved", description: "Your personal details are up to date." });
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not save your profile",
        description: describeError(cause),
      });
    } finally {
      setIsSaving(false);
    }
  }

  const role = profile ? toRole(profile.role) : null;
  const providerType = profile ? toProviderType(profile.providerType) : null;
  const verification = profile ? toVerificationStatus(profile.verificationStatus) : null;
  const verificationCopy = verification ? VERIFICATION_COPY[verification] : null;

  return (
    <DashboardShell
      workspace="account"
      title="Profile settings"
      description="Your name, contact number, short bio and profile photo. These details appear on your account and, for practitioners, on your public listing."
    >
      {isLoading && !profile ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <Skeleton className="h-72 rounded-lg" />
          <Skeleton className="h-96 rounded-lg" />
        </div>
      ) : error && !profile ? (
        <div className="rounded-lg border border-danger-500/30 bg-danger-50 p-5 dark:bg-danger-700/10">
          <p className="text-sm text-danger-700 dark:text-danger-100">{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : form && profile ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="size-4 text-primary-600" aria-hidden="true" />
                Account
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4 text-center">
              <div className="relative">
                {form.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.image}
                    alt={`${form.name || "Your"} profile photo`}
                    className="size-24 rounded-full object-cover ring-1 ring-border"
                  />
                ) : (
                  <Avatar name={form.name || profile.email} size="lg" className="size-24 text-2xl" />
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="absolute -bottom-1 -right-1 grid size-11 place-items-center rounded-full border border-border bg-surface text-foreground shadow-sm transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-60"
                  aria-label="Upload profile photo"
                >
                  {isUploading ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="size-4" aria-hidden="true" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={onPickFile}
                  aria-label="Choose a profile photo"
                />
              </div>

              <div>
                <p className="text-base font-semibold tracking-tight">{profile.name}</p>
                <p className="text-sm text-muted-foreground">{profile.email}</p>
              </div>

              <div className="flex flex-wrap justify-center gap-1.5">
                {role ? <Badge tone="primary">{ROLE_LABELS[role]}</Badge> : null}
                {providerType && role === "OPERATOR" ? (
                  <Badge tone="neutral">{PROVIDER_TYPE_LABELS[providerType]}</Badge>
                ) : null}
                {verificationCopy && verificationCopy.tone !== "neutral" ? (
                  <Badge tone={verificationCopy.tone}>{verificationCopy.label}</Badge>
                ) : null}
              </div>

              {verificationCopy && verification !== "NOT_REQUIRED" ? (
                <p className="text-xs leading-relaxed text-muted-foreground">{verificationCopy.description}</p>
              ) : null}

              <p className="text-xs leading-relaxed text-muted-foreground">
                Photos are stored through the server-side image host. If uploads are not configured on this
                deployment, the API explains why and your initials remain in place.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Personal details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                <Field label="Full name" htmlFor="settings-name" required error={errors.name}>
                  <Input
                    id="settings-name"
                    name="name"
                    autoComplete="name"
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    aria-invalid={Boolean(errors.name)}
                  />
                </Field>

                <Field
                  label="Email"
                  htmlFor="settings-email"
                  hint="Email is managed by your sign-in account and cannot be changed here."
                >
                  <Input id="settings-email" value={profile.email} disabled readOnly />
                </Field>

                <Field label="Phone" htmlFor="settings-phone" error={errors.phone}>
                  <Input
                    id="settings-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(event) => update("phone", event.target.value)}
                    aria-invalid={Boolean(errors.phone)}
                    placeholder="+8801XXXXXXXXX"
                  />
                </Field>

                <Field label="Short bio" htmlFor="settings-bio" error={errors.bio} hint="Up to 500 characters.">
                  <Textarea
                    id="settings-bio"
                    name="bio"
                    value={form.bio}
                    onChange={(event) => update("bio", event.target.value)}
                    aria-invalid={Boolean(errors.bio)}
                    placeholder="A sentence or two about yourself."
                  />
                </Field>

                <div className="flex justify-end">
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="size-4" aria-hidden="true" />
                    )}
                    {isSaving ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </DashboardShell>
  );
}
