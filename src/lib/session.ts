"use client";

import { useSession } from "./auth-client";
import {
  toProviderType,
  toRole,
  toVerificationStatus,
  type ProviderType,
  type Role,
  type VerificationStatus,
} from "./roles";

/**
 * Session access for UI.
 *
 * The Better Auth client cannot infer the server's `additionalFields` across
 * repositories, so the raw payload is narrowed here with the same guards the
 * backend uses. Nothing downstream reads `role` straight off the session —
 * authorization always happens on the API, this only drives presentation.
 */

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: Role | null;
  providerType: ProviderType | null;
  verificationStatus: VerificationStatus | null;
}

export interface AuthState {
  user: SessionUser | null;
  isPending: boolean;
  isAuthenticated: boolean;
  /** Re-reads the session cookie from the API; useful before treating a user as signed out. */
  refetch: () => Promise<unknown>;
}

function normalise(raw: unknown): SessionUser | null {
  if (!raw || typeof raw !== "object") return null;

  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.id !== "string" || typeof candidate.email !== "string") return null;

  return {
    id: candidate.id,
    name: typeof candidate.name === "string" && candidate.name.trim() ? candidate.name : candidate.email,
    email: candidate.email,
    emailVerified: candidate.emailVerified === true,
    image: typeof candidate.image === "string" ? candidate.image : null,
    role: toRole(candidate.role),
    providerType: toProviderType(candidate.providerType),
    verificationStatus: toVerificationStatus(candidate.verificationStatus),
  };
}

export function useAuth(): AuthState {
  const { data, isPending, refetch } = useSession();

  const user = normalise(data?.user);
  const stillLoading = isPending && !user;

  return {
    user,
    isPending: stillLoading,
    isAuthenticated: Boolean(user),
    refetch,
  };
}
