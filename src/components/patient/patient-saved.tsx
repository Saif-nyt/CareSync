"use client";

import { BookmarkX, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { SpecialistCard } from "@/components/specialists/specialist-card";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { DoctorSummary } from "@/lib/api";
import { listSavedSpecialists, unsaveSpecialist } from "@/lib/endpoints";
import { describeError, useAsyncData } from "@/lib/use-async-data";

export function PatientSaved() {
  const { toast } = useToast();
  const { data, error, isLoading, reload, setData } = useAsyncData<{ items: DoctorSummary[] }>(
    listSavedSpecialists,
    "patient-saved",
  );
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function remove(doctorId: string) {
    setRemovingId(doctorId);
    try {
      await unsaveSpecialist(doctorId);
      setData((current) =>
        current ? { ...current, items: current.items.filter((item) => item._id !== doctorId) } : current,
      );
      toast({ tone: "success", title: "Removed from saved specialists" });
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not remove the specialist",
        description: describeError(cause),
      });
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <DashboardShell
      workspace="patient"
      title="Saved specialists"
      description="Practitioners you bookmarked to compare or consult later."
      actions={
        <Link href="/specialists" className={buttonClasses({ variant: "outline", size: "md" })}>
          Browse specialists
        </Link>
      }
    >
      {isLoading && !data ? (
        <LoadingPanel rows={3} />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No saved specialists yet"
          description="Open any specialist profile and choose Save specialist to keep them here."
          action={
            <Link href="/specialists" className={buttonClasses({ size: "md" })}>
              Find a specialist
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2">
          {data.items.map((specialist) => (
            <li key={specialist._id} className="flex flex-col gap-2">
              <SpecialistCard specialist={specialist} />
              <Button
                variant="outline"
                size="sm"
                disabled={removingId === specialist._id}
                onClick={() => void remove(specialist._id)}
                className="self-end"
              >
                <BookmarkX className="size-4" aria-hidden="true" />
                {removingId === specialist._id ? "Removing…" : "Remove"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </DashboardShell>
  );
}
