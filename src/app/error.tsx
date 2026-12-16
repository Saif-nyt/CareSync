"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button, buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

/**
 * Route-level error boundary.
 *
 * Errors are surfaced in the UI rather than the console, and never through a
 * browser alert.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Replace with the platform logger when telemetry lands.
    console.error("Route error:", error);
  }, [error]);

  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-danger-50 text-danger-600 dark:bg-danger-700/20 dark:text-danger-400">
        <TriangleAlert className="size-6" aria-hidden="true" />
      </span>

      <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
        Something went wrong on this page
      </h1>
      <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
        The page could not be displayed. You can try again — if it keeps happening, contact our support team
        and we will look into it.
      </p>

      {error.digest ? (
        <p className="mt-3 font-mono text-xs text-muted-foreground">Reference: {error.digest}</p>
      ) : null}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={reset}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Try again
        </Button>
        <Link href="/contact" className={buttonClasses({ variant: "outline", size: "lg" })}>
          Contact support
        </Link>
      </div>
    </Container>
  );
}
