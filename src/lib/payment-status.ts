import type { AppointmentPaymentStatus, Payment, PaymentStatus } from "./api";
import type { Tone } from "./roles";

export interface PaymentPresentation {
  label: string;
  tone: Tone;
  description: string;
}

/** Transaction-level statuses shown in payment history and receipts. */
export const PAYMENT_STATUS: Record<PaymentStatus, PaymentPresentation> = {
  PENDING: {
    label: "Pending",
    tone: "warning",
    description: "Checkout is open and waiting for Stripe's verified payment confirmation.",
  },
  PAID: {
    label: "Paid",
    tone: "success",
    description: "Payment was verified by Stripe's webhook.",
  },
  FAILED: {
    label: "Failed",
    tone: "danger",
    description: "The payment attempt was declined or could not be completed.",
  },
  CANCELLED: {
    label: "Cancelled",
    tone: "neutral",
    description: "The checkout was cancelled before payment completed.",
  },
  EXPIRED: {
    label: "Expired",
    tone: "neutral",
    description: "The checkout session expired before payment was completed.",
  },
  REFUNDED: {
    label: "Refunded",
    tone: "info",
    description: "The payment was refunded.",
  },
};

/** Appointment-level payment state synchronised from verified payments. */
export const APPOINTMENT_PAYMENT_STATUS: Record<AppointmentPaymentStatus, PaymentPresentation> = {
  UNPAID: {
    label: "Unpaid",
    tone: "neutral",
    description: "No payment has been confirmed for this appointment yet.",
  },
  PENDING: {
    label: "Payment pending",
    tone: "warning",
    description: "A Stripe Checkout session is open for this appointment.",
  },
  PAID: {
    label: "Paid",
    tone: "success",
    description: "The consultation fee has been paid and verified by Stripe.",
  },
  FAILED: {
    label: "Payment failed",
    tone: "danger",
    description: "The last payment attempt did not complete.",
  },
  REFUNDED: {
    label: "Refunded",
    tone: "info",
    description: "The payment for this appointment was refunded.",
  },
};

export const PAYMENT_STATUS_ORDER: PaymentStatus[] = [
  "PENDING",
  "PAID",
  "FAILED",
  "CANCELLED",
  "EXPIRED",
  "REFUNDED",
];

export interface PayableAppointment {
  status: string;
  paymentStatus: AppointmentPaymentStatus;
  scheduledAt: string;
}

/**
 * Mirrors the API's payability rules for presentation only — the API remains
 * the authority and re-checks ownership, status and timing on every request.
 */
export function canPayAppointment(appointment: PayableAppointment): boolean {
  if (appointment.status !== "PENDING" && appointment.status !== "CONFIRMED") return false;
  if (
    appointment.paymentStatus === "PAID" ||
    appointment.paymentStatus === "REFUNDED"
  ) {
    return false;
  }
  return new Date(appointment.scheduledAt).getTime() > Date.now();
}

export function paymentActionLabel(appointment: Pick<PayableAppointment, "paymentStatus">): string {
  return appointment.paymentStatus === "PENDING" ? "Continue payment" : "Pay now";
}

/** Formats the exact Stripe charge amount (minor units) for display. */
export function formatChargeAmount(
  payment: Pick<Payment, "chargeAmountMinor" | "chargeCurrency">,
): string {
  const currency = payment.chargeCurrency.toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(payment.chargeAmountMinor / 100);
  } catch {
    return `${(payment.chargeAmountMinor / 100).toFixed(2)} ${currency}`;
  }
}

export function formatDepartment(slug: string | null | undefined): string {
  if (!slug) return "Specialist consultation";
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
