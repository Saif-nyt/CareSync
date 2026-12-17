"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Container } from "@/components/ui/container";
import { ROLE_HOME } from "@/lib/roles";
import { useAuth } from "@/lib/session";

/** Sends a signed-in user to the dashboard that matches their role. */
export function DashboardRedirect() {
  const { user, isPending, refetch } = useAuth();
  const router = useRouter();

  const sessionCheckStarted = useRef(false);
  const [sessionConfirmedMissing, setSessionConfirmedMissing] = useState(false);

  useEffect(() => {
    if (isPending || user) return;

    // Confirm the cached "signed out" state with the API once before redirecting.
    if (sessionCheckStarted.current) {
      setSessionConfirmedMissing(true);
      return;
    }
    sessionCheckStarted.current = true;
    void refetch();
  }, [isPending, user, refetch]);

  useEffect(() => {
    if (isPending) return;

    if (user) {
      router.replace(ROLE_HOME[user.role ?? "USER"].dashboardHref);
      return;
    }

    if (sessionConfirmedMissing) {
      router.replace(`/login?next=${encodeURIComponent("/dashboard")}`);
    }
  }, [isPending, user, sessionConfirmedMissing, router]);

  return (
    <Container className="flex min-h-[40vh] flex-col items-center justify-center gap-3 py-14 text-center">
      <Loader2 className="size-6 animate-spin text-primary-600" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">
        {isPending ? "Checking your session…" : "Opening your dashboard…"}
      </p>
    </Container>
  );
}
