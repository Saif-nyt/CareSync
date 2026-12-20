"use client";

import { ArrowRight, Building2, LifeBuoy, Stethoscope } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ClinicAccountPanel } from "@/components/operator/clinic-account-panel";
import { ProfessionalProfile } from "@/components/operator/professional-profile";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requestOperatorAccess } from "@/lib/endpoints";
import { ROLE_LABELS } from "@/lib/roles";
import { useAuth } from "@/lib/session";
import { describeError } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

type UpgradeChoice = "DOCTOR" | "CLINIC";

export function OnboardingFlow() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [choice, setChoice] = useState<UpgradeChoice>("DOCTOR");
  const [isRequesting, setIsRequesting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  async function requestAccess() {
    setIsRequesting(true);
    setRequestError(null);
    try {
      await requestOperatorAccess(choice);
      toast({
        tone: "success",
        title: choice === "DOCTOR" ? "Practitioner access requested" : "Clinic access requested",
        description:
          choice === "DOCTOR"
            ? "Next, complete your professional profile for credential review."
            : "Your account is now registered as a clinic operator.",
      });
      // Reload so the Better Auth session reflects the role and provider type written by the API.
      window.location.reload();
    } catch (cause) {
      const message = describeError(cause);
      setRequestError(message);
      toast({ tone: "error", title: "Could not update your account", description: message });
      setIsRequesting(false);
    }
  }

  if (!user) return null;

  if (user.role === "ADMIN") {
    return (
      <DashboardShell
        workspace="account"
        title="Account setup"
        description="Administrator accounts are ready to use."
      >
        <Card>
          <CardHeader>
            <CardTitle>Administrator account</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-start gap-3">
            <p className="text-sm leading-relaxed text-muted-foreground">
              You are signed in as {ROLE_LABELS.ADMIN}. Verification, users, departments and platform
              analytics are managed from the admin workspace.
            </p>
            <Link href="/dashboard/admin" className={buttonClasses({ size: "md" })}>
              Open admin dashboard
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  if (user.role === "USER" || !user.providerType) {
    return (
      <DashboardShell
        workspace="account"
        title="Become a provider"
        description="Patient accounts can apply for a doctor or clinic operator account. Access is reviewed before a practitioner is listed publicly."
      >
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Choose the type of account you need</CardTitle>
            <p className="text-sm text-muted-foreground">
              Your current account is a patient account. Requesting provider access changes the
              account type on the server — it does not change any existing appointments or records.
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Provider type">
              <button
                type="button"
                role="radio"
                aria-checked={choice === "DOCTOR"}
                onClick={() => setChoice("DOCTOR")}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
                  choice === "DOCTOR"
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-950"
                    : "border-border hover:bg-surface-muted",
                )}
              >
                <Stethoscope className="size-5 text-primary-600" aria-hidden="true" />
                <span className="text-sm font-semibold">Doctor / practitioner</span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  Complete a professional profile with qualifications and registration number for
                  admin verification, then publish slots and manage a patient queue.
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={choice === "CLINIC"}
                onClick={() => setChoice("CLINIC")}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
                  choice === "CLINIC"
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-950"
                    : "border-border hover:bg-surface-muted",
                )}
              >
                <Building2 className="size-5 text-primary-600" aria-hidden="true" />
                <span className="text-sm font-semibold">Clinic</span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  Register a clinic operator account. Complete a clinic profile with location, contact
                  details and facilities for admin verification and the public clinic directory.
                </span>
              </button>
            </div>

            {requestError ? (
              <p role="alert" className="text-sm font-medium text-danger-700 dark:text-danger-300">
                {requestError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => void requestAccess()} disabled={isRequesting}>
                {isRequesting ? "Requesting…" : "Request provider access"}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              <Link href="/dashboard/patient" className={buttonClasses({ variant: "ghost", size: "md" })}>
                Back to patient dashboard
              </Link>
            </div>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  if (user.providerType === "CLINIC") {
    return (
      <DashboardShell
        workspace="account"
        title="Account setup"
        description="Your clinic operator account is registered. Review what is available and your verification status."
      >
        <ClinicAccountPanel />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      workspace="account"
      title="Practitioner onboarding"
      description="Complete your professional profile and add credential links for admin verification. Your public listing goes live only after approval."
    >
      <div className="flex flex-col gap-6">
        <ProfessionalProfile />
        <div className="rounded-lg border border-border bg-surface-muted p-4">
          <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
            <LifeBuoy className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
            <span>
              Need help with verification? Contact the CareSync support team through the{" "}
              <Link
                href="/contact"
                className="font-semibold text-primary-700 underline-offset-4 hover:underline dark:text-primary-400"
              >
                contact page
              </Link>
              .
            </span>
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
