/**
 * Server-side API helper.
 *
 * Public pages read CareSync data during rendering. Authenticated dashboards
 * use the browser client in `lib/api.ts` instead, because the session cookie is
 * forwarded by the browser.
 */

import { API_BASE_URL } from "./api";

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

/**
 * Fetches a public endpoint on the server.
 *
 * Returns `null` when the API is unreachable so a page can render an honest
 * empty state instead of throwing a 500 during prerender.
 */
export async function serverGet<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!response.ok) return null;

    const payload = (await response.json()) as Envelope<T>;
    return payload?.data ?? null;
  } catch {
    return null;
  }
}