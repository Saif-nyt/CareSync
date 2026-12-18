import { Badge } from "@/components/ui/badge";
import type { AppointmentPaymentStatus, PaymentStatus } from "@/lib/api";
import { APPOINTMENT_PAYMENT_STATUS, PAYMENT_STATUS } from "@/lib/payment-status";

/** Badge for a payment transaction status (Pending, Paid, Failed, …). */
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const presentation = PAYMENT_STATUS[status];

  return (
    <Badge tone={presentation.tone} title={presentation.description}>
      {presentation.label}
    </Badge>
  );
}

/** Badge for the payment state mirrored on an appointment. */
export function AppointmentPaymentBadge({ status }: { status: AppointmentPaymentStatus }) {
  const presentation = APPOINTMENT_PAYMENT_STATUS[status];

  return (
    <Badge tone={presentation.tone} title={presentation.description}>
      {presentation.label}
    </Badge>
  );
}
