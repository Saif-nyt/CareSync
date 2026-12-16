"use client";

import { useSearchParams } from "next/navigation";

import { AuthForm } from "@/components/auth/auth-form";

type AccountType = "PATIENT" | "DOCTOR" | "CLINIC";

const allowed: AccountType[] = ["PATIENT", "DOCTOR", "CLINIC"];

/**
 * Reads the optional `?type=` pre-selection (used by the "Specialist sign-up"
 * and "Clinic sign-up" links) and hands it to the form.
 */
export function RegisterForm() {
  const searchParams = useSearchParams();
  const requested = (searchParams.get("type") ?? "").toUpperCase() as AccountType;

  const initialAccountType = allowed.includes(requested) ? requested : "PATIENT";

  return <AuthForm mode="sign-up" initialAccountType={initialAccountType} />;
}
