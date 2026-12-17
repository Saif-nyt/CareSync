import type { AppointmentStatus } from "@/lib/api";
import type { Tone } from "@/lib/roles";

export interface StatusPresentation {
  label: string;
  tone: Tone;
  description: string;
}

export const APPOINTMENT_STATUS: Record<AppointmentStatus, StatusPresentation> = {
  PENDING: {
    label: "Pending confirmation",
    tone: "warning",
    description: "Waiting for the practitioner to confirm this appointment.",
  },
  CONFIRMED: {
    label: "Confirmed",
    tone: "primary",
    description: "The practitioner has confirmed this appointment.",
  },
  IN_PROGRESS: {
    label: "In progress",
    tone: "info",
    description: "The consultation is currently underway.",
  },
  COMPLETED: {
    label: "Completed",
    tone: "success",
    description: "This consultation has been completed.",
  },
  CANCELLED: {
    label: "Cancelled",
    tone: "danger",
    description: "This appointment was cancelled.",
  },
  NO_SHOW: {
    label: "No show",
    tone: "neutral",
    description: "The patient did not attend this appointment.",
  },
};

export const APPOINTMENT_STATUS_ORDER: AppointmentStatus[] = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

/** Actions a patient may take on an appointment from their dashboard. */
export function canPatientCancel(status: AppointmentStatus): boolean {
  return status === "PENDING" || status === "CONFIRMED";
}
