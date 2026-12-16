"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { signOut } from "@/lib/auth-client";

/**
 * Shared sign-out behaviour so the header menu and the mobile panel cannot
 * drift apart. Always surfaces the outcome as a toast, never an alert.
 */
export function useSignOut() {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, setIsPending] = useState(false);

  const signOutNow = useCallback(async () => {
    setIsPending(true);
    const { error } = await signOut();
    setIsPending(false);

    if (error) {
      toast({
        tone: "error",
        title: "Could not sign you out",
        description: error.message ?? "The session could not be closed. Please try again.",
      });
      return;
    }

    toast({ tone: "success", title: "Signed out", description: "Your session has been closed." });
    router.push("/");
    router.refresh();
  }, [router, toast]);

  return { signOut: signOutNow, isPending };
}

/** Toast used wherever a destination is intentionally not built yet. */
export function useComingSoon() {
  const { toast } = useToast();

  return useCallback(
    (feature: string) => {
      toast({
        tone: "info",
        title: `${feature} is coming soon`,
        description: "This area ships in the next release. Nothing is broken — it simply is not built yet.",
      });
    },
    [toast],
  );
}
