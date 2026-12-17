"use client";

import { BookingPanel } from "@/components/booking/booking-panel";
import { Skeleton } from "@/components/ui/skeleton";
import type { ConsultationMode } from "@/lib/api";
import { useAuth } from "@/lib/session";

interface BookingPanelWithAuthProps {
  doctorId: string;
  doctorName: string;
  defaultMode?: ConsultationMode;
}

/** Reads the session on the client and hands authentication state to the panel. */
export function BookingPanelWithAuth({ doctorId, doctorName, defaultMode }: BookingPanelWithAuthProps) {
  const { isAuthenticated, isPending } = useAuth();

  if (isPending) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  return (
    <BookingPanel
      doctorId={doctorId}
      doctorName={doctorName}
      isAuthenticated={isAuthenticated}
      defaultMode={defaultMode}
    />
  );
}
