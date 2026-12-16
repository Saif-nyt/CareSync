import { createAuthClient } from "better-auth/react";

/**
 * CareSync auth client.
 *
 * The Better Auth *server* lives in the Express API; this is only the browser
 * client. `baseURL` points at the API origin and Better Auth appends its own
 * `/api/auth` base path, so session cookies are issued by the API and shared
 * on `localhost` across ports.
 */
export const AUTH_BASE_URL =
  process.env.NEXT_PUBLIC_AUTH_URL?.replace(/\/+$/, "") ?? "http://localhost:5001";

export const authClient = createAuthClient({
  baseURL: AUTH_BASE_URL,
});

export const { useSession, signIn, signUp, signOut } = authClient;
