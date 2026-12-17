"use client";

import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button, buttonClasses } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { listSavedSpecialists, saveSpecialist, unsaveSpecialist } from "@/lib/endpoints";
import { useAuth } from "@/lib/session";

/**
 * Saves or removes a specialist for the signed-in patient.
 *
 * There is no per-doctor "saved" flag in the API, so the button reads the
 * patient's saved list once to determine its initial state.
 */
export function SaveSpecialistButton({ doctorId }: { doctorId: string }) {
  const { user, isPending } = useAuth();
  const { toast } = useToast();
  const pathname = usePathname();

  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  const loadSaved = useCallback(async () => {
    if (!user || user.role !== "USER") {
      setIsLoading(false);
      return;
    }

    try {
      const data = await listSavedSpecialists();
      setIsSaved(data.items.some((item) => item._id === doctorId));
    } catch {
      // A failed lookup just leaves the button in its unsaved state.
    } finally {
      setIsLoading(false);
    }
  }, [doctorId, user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadSaved();
  }, [loadSaved]);

  if (isPending) {
    return <div className="h-11 w-full animate-pulse rounded-md bg-surface-sunken" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(pathname)}`}
        className={buttonClasses({ variant: "outline", size: "md", className: "w-full" })}
      >
        <Bookmark className="size-4" aria-hidden="true" />
        Sign in to save
      </Link>
    );
  }

  if (user.role !== "USER") return null;

  async function toggle() {
    setIsBusy(true);
    try {
      if (isSaved) {
        await unsaveSpecialist(doctorId);
        setIsSaved(false);
        toast({ tone: "success", title: "Removed from saved specialists" });
      } else {
        await saveSpecialist(doctorId);
        setIsSaved(true);
        toast({ tone: "success", title: "Saved to your specialists" });
      }
    } catch (error) {
      toast({
        tone: "error",
        title: "Could not update your saved list",
        description: error instanceof ApiError ? error.message : "Please try again.",
      });
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <Button
      variant="outline"
      size="md"
      className="w-full"
      onClick={() => void toggle()}
      disabled={isLoading || isBusy}
      aria-pressed={isSaved}
    >
      {isBusy ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : isSaved ? (
        <BookmarkCheck className="size-4" aria-hidden="true" />
      ) : (
        <Bookmark className="size-4" aria-hidden="true" />
      )}
      {isSaved ? "Saved" : "Save specialist"}
    </Button>
  );
}
