/**
 * Role vocabulary, shared with the API.
 *
 * `role` is the capability label, `providerType` is what kind of account this
 * is, and `verificationStatus` tracks operator onboarding. These unions mirror
 * `src/types/auth.ts` in the backend exactly.
 */

export const ROLES = ["USER", "OPERATOR", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const PROVIDER_TYPES = ["PATIENT", "DOCTOR", "CLINIC"] as const;
export type ProviderType = (typeof PROVIDER_TYPES)[number];

export const VERIFICATION_STATUSES = ["NOT_REQUIRED", "PENDING", "VERIFIED", "REJECTED"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

/** Badge tone names map to the semantic colour tokens in `globals.css`. */
export type Tone = "neutral" | "primary" | "accent" | "success" | "warning" | "danger" | "info";

export const ROLE_LABELS: Record<Role, string> = {
  USER: "Patient",
  OPERATOR: "Operator",
  ADMIN: "Administrator",
};

export const PROVIDER_TYPE_LABELS: Record<ProviderType, string> = {
  PATIENT: "Patient",
  DOCTOR: "Doctor",
  CLINIC: "Clinic",
};

export const ROLE_TONES: Record<Role, Tone> = {
  USER: "primary",
  OPERATOR: "accent",
  ADMIN: "neutral",
};

export const VERIFICATION_COPY: Record<
  VerificationStatus,
  { label: string; tone: Tone; description: string }
> = {
  NOT_REQUIRED: {
    label: "No verification needed",
    tone: "neutral",
    description: "Patient accounts do not require credential verification.",
  },
  PENDING: {
    label: "Verification pending",
    tone: "warning",
    description:
      "Your credentials are queued for admin review. Your listing stays hidden from search until approved.",
  },
  VERIFIED: {
    label: "Verified",
    tone: "success",
    description: "Your credentials have been reviewed and approved.",
  },
  REJECTED: {
    label: "Verification rejected",
    tone: "danger",
    description: "Your submission was not approved. Update your credentials and resubmit.",
  },
};

/** Narrow an unknown value coming from the session payload. */
export function toRole(value: unknown): Role | null {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value)
    ? (value as Role)
    : null;
}

export function toProviderType(value: unknown): ProviderType | null {
  return typeof value === "string" && (PROVIDER_TYPES as readonly string[]).includes(value)
    ? (value as ProviderType)
    : null;
}

export function toVerificationStatus(value: unknown): VerificationStatus | null {
  return typeof value === "string" && (VERIFICATION_STATUSES as readonly string[]).includes(value)
    ? (value as VerificationStatus)
    : null;
}

export interface RoleHome {
  /** Where "Dashboard" should point for this role. */
  dashboardHref: string;
  /** Label for the identity area, e.g. "Appointments". */
  workspaceLabel: string;
}

/**
 * Role-aware destination map.
 *
 * The dashboards are being built in subsequent phases. Until a destination
 * exists, its entry is marked `available: false` so the UI can disable the
 * link and explain why rather than pointing at a page that does not exist.
 */
export const ROLE_HOME: Record<Role, RoleHome & { available: boolean }> = {
  USER: {
    dashboardHref: "/dashboard/patient",
    workspaceLabel: "Your appointments, records and prescriptions.",
    available: true,
  },
  OPERATOR: {
    dashboardHref: "/dashboard/operator",
    workspaceLabel: "Your schedule, patient queue and practice profile.",
    available: true,
  },
  ADMIN: {
    dashboardHref: "/dashboard/admin",
    workspaceLabel: "Verification, users, departments and platform health.",
    available: true,
  },
};
