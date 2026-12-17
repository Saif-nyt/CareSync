"use client";

import { useCallback, useEffect, useState } from "react";

import { ApiError } from "./api";

/** Turns any thrown value into a message that is safe to show to a user. */
export function describeError(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export interface AsyncDataState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
  /** Re-runs the loader; useful for retry buttons and post-mutation refresh. */
  reload: () => void;
  /** Replace the cached value after a local mutation. */
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

/**
 * Small data-fetching hook for dashboard panels.
 *
 * `key` must change whenever the request should be re-issued (for example the
 * JSON encoding of the query parameters); `loader` is kept in a ref so callers
 * do not need to memoise it. Loading state is only written from the effect
 * after the request lifecycle starts.
 */
export function useAsyncData<T>(
  loader: () => Promise<T>,
  key: string,
  options: { enabled?: boolean } = {},
): AsyncDataState<T> {
  const enabled = options.enabled ?? true;

  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    // The request starts here; the state write reflects an external operation,
    // not derived React state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoading(true);
    setError(null);

    loader()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((cause) => {
        if (active) setError(describeError(cause));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
    // The loader closes over the latest props; `key` names every input that
    // should trigger a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, nonce, enabled]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  return { data, error, isLoading, reload, setData };
}
