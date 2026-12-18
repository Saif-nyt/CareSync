"use client";

import { Check, CircleX, LockKeyhole } from "lucide-react";
import Link from "next/link";

import { OrderSummary } from "@/components/checkout/order-summary";
import { Button, buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import type { AppointmentPaymentsResponse, Payment } from "@/lib/api";
import { getAppointmentPayments, getPayment } from "@/lib/endpoints";
import { canPayAppointment, PAYMENT_STATUS } from "@/lib/payment-status";
import { useAuth } from "@/lib/session";
import { useAsyncData } from "@/lib/use-async-data";

interface FailView {
  appointment: AppointmentPaymentsResponse["appointment"] | null;
  chargePreview: AppointmentPaymentsResponse["chargePreview"] | null;
  items: Payment[];
  latest: Payment | null;
}

function FailSkeleton() {
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4" aria-busy="true">
        <Skeleton className="size-16 rounded-full" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-4 w-full" />
      </div>
    </Container>
  );
}

/**
 * `/payment/fail` — failed payment handler.
 *
 * Displays the failure recorded by the backend (from Stripe's webhook) and
 * lets the patient retry. It never assumes a failure without API data unless
 * no reference was provided.
 */
export function PaymentFail({
  appointmentId,
  paymentId,
}: {
  appointmentId: string | null;
  paymentId: string | null;
}) {
  const { isPending: isAuthPending, isAuthenticated } = useAuth();
  const hasReference = Boolean(appointmentId || paymentId);

  const { data, error, isLoading, reload } = useAsyncData<FailView>(
    async () => {
      if (appointmentId) {
        const result = await getAppointmentPayments(appointmentId);
        return {
          appointment: result.appointment,
          chargePreview: result.chargePreview,
          items: result.items,
          latest: result.latest,
        };
      }

      const payment = await getPayment(paymentId as string);
      return { appointment: null, chargePreview: null, items: [payment], latest: payment };
    },
    `payment-fail:${appointmentId ?? "none"}:${paymentId ?? "none"}`,
    { enabled: isAuthenticated && hasReference },
  );

  const appointment = data?.appointment ?? null;
  const items = data?.items ?? [];
  const failedPayment =
    (paymentId ? items.find((item) => item._id === paymentId) : null) ??
    items.find((item) => item.status === "FAILED") ??
    null;
  const paidPayment = items.find((item) => item.status === "PAID") ?? null;
  const payable = appointment ? canPayAppointment(appointment) : false;
  const retryHref = appointmentId
    ? `/checkout?appointmentId=${encodeURIComponent(appointmentId)}`
    : "/dashboard/patient/appointments";

  if (isAuthPending) return <FailSkeleton />;

  if (!hasReference) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-full bg-danger-50 text-danger-600 ring-8 ring-danger-50/60 dark:bg-danger-700/20 dark:text-danger-100">
            <CircleX className="size-7" aria-hidden="true" />
          </span>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-danger-700 dark:text-danger-100">
            Payment failed
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Your payment was not completed
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Stripe could not complete this payment attempt. No payment has been confirmed for your
            appointment. You can try again or review your payment history.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link href="/dashboard/patient/payments" className={buttonClasses({ size: "md" })}>
              Payment history
            </Link>
            <Link href="/dashboard/patient/appointments" className={buttonClasses({ variant: "outline", size: "md" })}>
              My appointments
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  if (!isAuthenticated) {
    const next = `/payment/fail?${new URLSearchParams({
      ...(appointmentId ? { appointmentId } : {}),
      ...(paymentId ? { paymentId } : {}),
    }).toString()}`;

    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-full bg-danger-50 text-danger-600 ring-8 ring-danger-50/60 dark:bg-danger-700/20 dark:text-danger-100">
            <CircleX className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">
            Payment not completed
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Sign in with the patient account that booked the appointment to see the payment status,
            failure reason and try again.
          </p>
          <span className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            Your payment is only recorded after Stripe verifies it.
          </span>
          <Link
            href={`/login?next=${encodeURIComponent(next)}`}
            className={buttonClasses({ size: "md", className: "mt-6" })}
          >
            Sign in
          </Link>
        </div>
      </Container>
    );
  }

  if (isLoading && !data) return <FailSkeleton />;

  if (error && !data) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-full bg-danger-50 text-danger-600 dark:bg-danger-700/20 dark:text-danger-100">
            <CircleX className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">Payment not completed</h1>
          <p className="mt-3 text-sm text-muted-foreground">{error}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={reload}>
              Try again
            </Button>
            <Link
              href="/dashboard/patient/payments"
              className={buttonClasses({ variant: "ghost" })}
            >
              Payment history
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  if (appointment?.paymentStatus === "PAID" && paidPayment) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-full bg-success-50 text-success-700 ring-8 ring-success-50/60 dark:bg-success-700/20 dark:text-success-100">
            <Check className="size-7" strokeWidth={2.5} aria-hidden="true" />
          </span>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-success-700 dark:text-success-100">
            Payment received
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            This appointment is already paid
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            A later attempt or another session completed successfully. No further payment is needed.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link
              href={`/dashboard/patient/payments/${paidPayment._id}`}
              className={buttonClasses({ size: "md" })}
            >
              View receipt
            </Link>
            <Link
              href={`/dashboard/patient/appointments/${appointment._id}`}
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              View appointment
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  const reason = failedPayment?.failureReason;
  const statusLabel = failedPayment ? PAYMENT_STATUS[failedPayment.status].label.toLowerCase() : null;

  return (
    <Container className="py-10 sm:py-14">
      <div className="mx-auto max-w-xl">
        <div className="flex flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-full bg-danger-50 text-danger-600 ring-8 ring-danger-50/60 dark:bg-danger-700/20 dark:text-danger-100">
            <CircleX className="size-7" aria-hidden="true" />
          </span>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-danger-700 dark:text-danger-100">
            Payment failed
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Your payment was not completed
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {failedPayment?.status === "FAILED"
              ? `${reason || "Stripe declined or could not complete this payment attempt."} No payment was confirmed for this appointment, and you have not been charged for this failed attempt.`
              : "Stripe did not complete this payment attempt. No payment has been confirmed for this appointment."}
          </p>
          {failedPayment && failedPayment.status !== "FAILED" && statusLabel ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Latest attempt status: {statusLabel}. You can retry payment below.
            </p>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row sm:flex-wrap">
          {(!appointment || payable) ? (
            <Link href={retryHref} className={buttonClasses({ size: "md" })}>
              Try payment again
            </Link>
          ) : null}
          {appointment ? (
            <Link
              href={`/dashboard/patient/appointments/${appointment._id}`}
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              View appointment
            </Link>
          ) : null}
          <Link
            href="/dashboard/patient/payments"
            className={buttonClasses({ variant: "ghost", size: "md" })}
          >
            Payment history
          </Link>
        </div>

        {appointment ? (
          <OrderSummary
            appointment={appointment}
            chargePreview={data?.chargePreview}
            className="mx-auto mt-8 max-w-md text-left"
          />
        ) : null}
      </div>
    </Container>
  );
}
