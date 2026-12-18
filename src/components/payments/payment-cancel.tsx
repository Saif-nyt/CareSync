"use client";

import { Ban, CalendarDays, LockKeyhole } from "lucide-react";
import Link from "next/link";

import { OrderSummary } from "@/components/checkout/order-summary";
import { Button, buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import type { AppointmentPaymentsResponse } from "@/lib/api";
import { getAppointmentPayments } from "@/lib/endpoints";
import { formatFee } from "@/lib/format";
import { canPayAppointment } from "@/lib/payment-status";
import { useAuth } from "@/lib/session";
import { useAsyncData } from "@/lib/use-async-data";

function CancelSkeleton() {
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
 * `/payment/cancel` — Stripe's `cancel_url` landing page.
 *
 * Returning here never changes payment state; the API remains the authority.
 */
export function PaymentCancel({ appointmentId }: { appointmentId: string | null }) {
  const { isPending: isAuthPending, isAuthenticated } = useAuth();

  const { data, error, isLoading, reload } = useAsyncData<AppointmentPaymentsResponse>(
    () => getAppointmentPayments(appointmentId as string),
    `payment-cancel:${appointmentId ?? "none"}`,
    { enabled: Boolean(appointmentId) && isAuthenticated },
  );

  const appointment = data?.appointment ?? null;
  const paidPayment = data?.items.find((item) => item.status === "PAID") ?? null;
  const payable = appointment ? canPayAppointment(appointment) : false;

  const shell = (children: React.ReactNode) => <Container className="py-10 sm:py-14">{children}</Container>;

  if (!appointmentId) {
    return shell(
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-warning-50 text-warning-700 ring-8 ring-warning-50/60 dark:bg-warning-700/20 dark:text-warning-100">
          <Ban className="size-7" aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-warning-700 dark:text-warning-100">
          Checkout cancelled
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Payment cancelled</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          You left Stripe Checkout before completing payment. No payment has been confirmed for
          this appointment.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Link href="/dashboard/patient/appointments" className={buttonClasses({ size: "md" })}>
            My appointments
          </Link>
          <Link href="/" className={buttonClasses({ variant: "outline", size: "md" })}>
            Back to home
          </Link>
        </div>
      </div>,
    );
  }

  if (isAuthPending) return <CancelSkeleton />;

  if (!isAuthenticated) {
    return shell(
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-warning-50 text-warning-700 ring-8 ring-warning-50/60 dark:bg-warning-700/20 dark:text-warning-100">
          <Ban className="size-7" aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-warning-700 dark:text-warning-100">
          Checkout cancelled
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Payment cancelled</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          You left Stripe Checkout before completing payment. Sign in with the patient account
          that booked the appointment to check its payment status and try again.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(`/checkout?appointmentId=${appointmentId}`)}`}
          className={buttonClasses({ size: "md", className: "mt-6" })}
        >
          Sign in
        </Link>
      </div>,
    );
  }

  if (isLoading && !data) return <CancelSkeleton />;

  if (error && !data) {
    return shell(
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-warning-50 text-warning-700 dark:bg-warning-700/20 dark:text-warning-100">
          <Ban className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Payment cancelled</h1>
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
      </div>,
    );
  }

  if (appointment?.paymentStatus === "PAID" && paidPayment) {
    return shell(
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-success-50 text-success-700 ring-8 ring-success-50/60 dark:bg-success-700/20 dark:text-success-100">
          <CalendarDays className="size-7" aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-success-700 dark:text-success-100">
          Already paid
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          This appointment is already paid
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Stripe confirmed your payment of {formatFee(paidPayment.amount)} for{" "}
          {appointment.doctorName}. No further payment is needed.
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
      </div>,
    );
  }

  return shell(
    <div className="mx-auto max-w-xl">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-warning-50 text-warning-700 ring-8 ring-warning-50/60 dark:bg-warning-700/20 dark:text-warning-100">
          <Ban className="size-7" aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-warning-700 dark:text-warning-100">
          Checkout cancelled
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Payment cancelled</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          You left Stripe Checkout before completing payment. No payment has been confirmed for
          this appointment, so it remains{" "}
          {appointment?.paymentStatus === "PENDING" ? "pending payment" : "unpaid"}.
        </p>
        {appointment?.paymentStatus === "PENDING" ? (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Your checkout session may still be open — continuing payment below resumes it.
          </p>
        ) : null}
        {!appointment ? (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            Sign in as the patient who booked this appointment to view its status.
          </p>
        ) : null}
      </div>

      {appointment ? (
        <>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row sm:flex-wrap">
            {payable ? (
              <Link
                href={`/checkout?appointmentId=${appointment._id}`}
                className={buttonClasses({ size: "md" })}
              >
                Try payment again
              </Link>
            ) : null}
            <Link
              href={`/dashboard/patient/appointments/${appointment._id}`}
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              View appointment
            </Link>
            <Link
              href="/dashboard/patient/payments"
              className={buttonClasses({ variant: "ghost", size: "md" })}
            >
              Payment history
            </Link>
          </div>
          <OrderSummary
            appointment={appointment}
            chargePreview={data?.chargePreview}
            className="mx-auto mt-8 max-w-md text-left"
          />
        </>
      ) : null}
    </div>,
  );
}
