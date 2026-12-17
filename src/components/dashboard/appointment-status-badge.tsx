import { Badge } from "@/components/ui/badge";
import type { AppointmentStatus } from "@/lib/api";
import { APPOINTMENT_STATUS } from "@/lib/appointment-status";

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  const presentation = APPOINTMENT_STATUS[status];

  return <Badge tone={presentation.tone}>{presentation.label}</Badge>;
}
