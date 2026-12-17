"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ClinicAccountPanel } from "@/components/operator/clinic-account-panel";
import { ProfessionalProfile } from "@/components/operator/professional-profile";
import { useAuth } from "@/lib/session";

export function OperatorProfilePage() {
  const { user } = useAuth();
  const isClinic = user?.providerType === "CLINIC";

  return (
    <DashboardShell
      workspace="operator"
      title={isClinic ? "Clinic account" : "Professional profile"}
      description={
        isClinic
          ? "Your clinic operator account details and verification status."
          : "Your credentials, specialties, registration number, fee and verification status."
      }
    >
      {isClinic ? <ClinicAccountPanel /> : <ProfessionalProfile />}
    </DashboardShell>
  );
}
