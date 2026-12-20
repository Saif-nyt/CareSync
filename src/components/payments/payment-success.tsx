"use client";

import {
  CalendarDays,
  Check,
  CircleX,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  LockKeyhole,
  RotateCcw,
  ShieldCheck,
  Video,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { CheckoutStepper } from "@/components/checkout/checkout-stepper";
import { AppointmentStatusBadge } from "@/components/dashboard/appointment-status-badge";
import { PaymentStatusBadge } from "@/components/payments/payment-status-badge";
import { useToast } from "@/components/providers/toast-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { AppointmentPaymentsResponse, Payment } from "@/lib/api";
import { getAppointmentPayments, listMyPayments } from "@/lib/endpoints";
import { formatChargeAmount, formatDepartment } from "@/lib/payment-status";
import { formatDate, formatDateTime, formatFee, formatTime } from "@/lib/format";
import { useAuth } from "@/lib/session";
import { useAsyncData } from "@/lib/use-async-data";

interface SuccessView {
  appointment: AppointmentPaymentsResponse["appointment"] | null;
  items: Payment[];
  latest: Payment | null;
}

interface PaymentSuccessProps {
  sessionId: string | null;
  appointmentId: string | null;
}

function shortReference(value: string): string {
  if (value.length <= 24) return value;
  return `${value.slice(0, 14)}…${value.slice(-8)}`;
}

function ResultSkeleton() {
  return (
    <Container className="py-12 sm:py-16">
      <div
        className="mx-auto flex max-w-4xl flex-col items-center gap-4"
        aria-busy="true"
        aria-label="Loading payment confirmation"
      >
        <Skeleton className="size-16 rounded-full" />
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-10 w-80 max-w-full" />
        <Skeleton className="h-4 w-full max-w-xl" />
        <Skeleton className="mt-4 h-64 w-full rounded-lg" />
      </div>
    </Container>
  );
}

/**
 * `/payment/success`
 *
 * Stripe's success redirect is only a hint that the patient finished checkout.
 * This page polls the CareSync API (which is only updated by the verified
 * Stripe webhook) until the payment is actually PAID, and never marks an
 * appointment paid on its own.
 */
const POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS = 30;

export function PaymentSuccess({ sessionId, appointmentId }: PaymentSuccessProps) {
  const { toast } = useToast();
  const { isPending: isAuthPending, isAuthenticated } = useAuth();
  const [pollCount, setPollCount] = useState(0);

  const hasReference = Boolean(sessionId || appointmentId);

  const { data, error, isLoading, reload } = useAsyncData<SuccessView>(
    async () => {
      if (appointmentId) {
        const result = await getAppointmentPayments(appointmentId);
        return { appointment: result.appointment, items: result.items, latest: result.latest };
      }

      const page = await listMyPayments({ limit: 50 });
      const matched = sessionId
        ? page.items.find((item) => item.stripeSessionId === sessionId) ?? null
        : null;
      return { appointment: null, items: matched ? [matched] : [], latest: matched };
    },
    `payment-success:${appointmentId ?? "none"}:${sessionId ?? "none"}`,
    { enabled: isAuthenticated && hasReference },
  );

  const matched = useMemo(() => {
    if (!data) return null;
    if (sessionId) {
      const bySession = data.items.find((item) => item.stripeSessionId === sessionId);
      if (bySession) return bySession;
    }
    return data.latest ?? null;
  }, [data, sessionId]);

  const isPaid =
    matched?.status === "PAID" || data?.appointment?.paymentStatus === "PAID";
  const isPending =
    !isPaid &&
    hasReference &&
    (matched?.status === "PENDING" ||
      (!matched && Boolean(appointmentId)) ||
      data?.appointment?.paymentStatus === "PENDING");

  useEffect(() => {
    // Keep polling while processing (including across transient API errors);
    // stop immediately on a terminal PAID/FAILED/CANCELLED/EXPIRED/REFUNDED state.
    if (!isAuthenticated || !hasReference || isPaid || !isPending || pollCount >= MAX_POLL_ATTEMPTS) {
      return;
    }
    const timer = setTimeout(() => {
      setPollCount((count) => count + 1);
      reload();
    }, POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [isAuthenticated, hasReference, isPaid, isPending, pollCount, reload]);

  async function copyReference(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast({ tone: "success", title: "Reference copied" });
    } catch {
      toast({
        tone: "error",
        title: "Couldn't copy the reference",
        description: "Select the reference text and copy it manually.",
      });
    }
  }

  const retryHref = appointmentId
    ? `/checkout?appointmentId=${encodeURIComponent(appointmentId)}`
    : "/dashboard/patient/appointments";

  if (!hasReference) {
    return (
      <Container className="py-12 sm:py-16">
        <EmptyState
          icon={LockKeyhole}
          title="No payment reference to confirm"
          description="Open your payment history to see the verified status of every transaction."
          action={
            <Link href="/dashboard/patient/payments" className={buttonClasses({ size: "md" })}>
              View payment history
            </Link>
          }
        />
      </Container>
    );
  }

  if (isAuthPending) return <ResultSkeleton />;

  if (!isAuthenticated) {
    const next = `/payment/success?${new URLSearchParams({
      ...(sessionId ? { session_id: sessionId } : {}),
      ...(appointmentId ? { appointmentId } : {}),
    }).toString()}`;

    return (
      <Container className="py-12 sm:py-16">
        <EmptyState
          icon={LockKeyhole}
          title="Sign in to view your payment confirmation"
          description="If you completed checkout, sign in with the patient account that booked the appointment to see the verified payment status and receipt."
          action={
            <Link
              href={`/login?next=${encodeURIComponent(next)}`}
              className={buttonClasses({ size: "md" })}
            >
              Sign in
            </Link>
          }
        />
      </Container>
    );
  }

  if (isLoading && !data) return <ResultSkeleton />;

  if (error && !data) {
    return (
      <Container className="py-12 sm:py-16">
        <EmptyState
          icon={LockKeyhole}
          title="We couldn't load this payment"
          description={error}
          action={
            <div className="flex flex-wrap justify-center gap-2">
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
          }
        />
      </Container>
    );
  }

  /* ------------------------------------------------------- verified success */
  if (isPaid && matched && data) {
    const appointment = data.appointment;
    const reference = matched.stripePaymentIntentId || matched.stripeSessionId || matched._id;
    const priceChanged = matched.chargeCurrency.toLowerCase() !== "bdt" || matched.fxRate !== 1;

    return (
      <>
        <div className="border-b border-border bg-surface-muted">
          <Container className="py-5">
            <CheckoutStepper current="confirmed" />
          </Container>
        </div>

        <Container className="py-10 sm:py-14">
          <div className="mx-auto max-w-4xl">
            <div className="flex flex-col items-center text-center">
              <span className="animate-scale-in relative grid size-16 place-items-center rounded-full bg-success-50 text-success-600 ring-8 ring-success-50/60 dark:bg-success-700/20 dark:text-success-100 dark:ring-success-700/10">
                <Check className="size-8" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-success-700 dark:text-success-100">
                Payment successful
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Your payment is confirmed
              </h1>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
                We&apos;ve received {formatFee(matched.amount)} for your consultation with{" "}
                {matched.doctorName}. A receipt is available in your payment history.
              </p>
            </div>

            <Card className="mt-10 overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-2">
                <section aria-labelledby="receipt-appointment-heading" className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <h2
                      id="receipt-appointment-heading"
                      className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      Appointment
                    </h2>
                    {appointment ? <AppointmentStatusBadge status={appointment.status} /> : null}
                  </div>

                  {appointment ? (
                    <>
                      <div className="mt-4 flex items-start gap-3">
                        <Avatar name={appointment.doctorName} size="md" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {appointment.doctorName}
                          </p>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {formatDepartment(appointment.doctorDepartmentSlug)}
                          </p>
                        </div>
                      </div>

                      <dl className="mt-5 flex flex-col gap-3 text-sm">
                        <div className="flex items-start gap-2.5">
                          <CalendarDays
                            className="mt-0.5 size-4 shrink-0 text-primary-600 dark:text-primary-400"
                            aria-hidden="true"
                          />
                          <div>
                            <dt className="text-xs text-muted-foreground">Date</dt>
                            <dd className="mt-0.5 font-medium">
                              {formatDate(appointment.scheduledAt)}
                            </dd>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Clock
                            className="mt-0.5 size-4 shrink-0 text-primary-600 dark:text-primary-400"
                            aria-hidden="true"
                          />
                          <div>
                            <dt className="text-xs text-muted-foreground">Time</dt>
                            <dd className="mt-0.5 font-medium">
                              {formatTime(appointment.scheduledAt)}
                              {appointment.endAt ? ` – ${formatTime(appointment.endAt)}` : ""}
                            </dd>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          {appointment.mode === "ONLINE" ? (
                            <Video
                              className="mt-0.5 size-4 shrink-0 text-primary-600 dark:text-primary-400"
                              aria-hidden="true"
                            />
                          ) : (
                            <MapPin
                              className="mt-0.5 size-4 shrink-0 text-primary-600 dark:text-primary-400"
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <dt className="text-xs text-muted-foreground">Mode</dt>
                            <dd className="mt-0.5 font-medium">
                              {appointment.mode === "ONLINE"
                                ? "Online video consultation"
                                : "In-person visit"}
                            </dd>
                          </div>
                        </div>
                      </dl>

                      <p className="mt-4 rounded-md bg-surface-muted p-3 text-xs leading-relaxed text-muted-foreground">
                        Booking reference{" "}
                        <span className="font-mono font-medium text-foreground">
                          {appointment.bookingRef}
                        </span>
                        {appointment.status === "PENDING"
                          ? " · Payment is recorded; the practitioner still needs to confirm the appointment itself."
                          : null}
                      </p>
                    </>
                  ) : (
                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                      Sign in and open your payment history to see the linked appointment.
                    </p>
                  )}
                </section>

                <section
                  aria-labelledby="receipt-payment-heading"
                  className="border-t border-border bg-surface-muted/60 p-5 sm:p-6 md:border-l md:border-t-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h2
                      id="receipt-payment-heading"
                      className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      Payment
                    </h2>
                    <PaymentStatusBadge status={matched.status} />
                  </div>

                  <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">
                    {formatFee(matched.amount)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Paid in full
                    {priceChanged
                      ? ` · Charged ${formatChargeAmount(matched)} via Stripe`
                      : " · Charged through Stripe"}
                  </p>

                  <dl className="mt-5 flex flex-col gap-2.5 border-t border-border pt-4 text-sm">
                    <div className="flex items-start justify-between gap-4">
                      <dt className="text-muted-foreground">Payment method</dt>
                      <dd className="flex items-center gap-1.5 text-right font-medium">
                        <CreditCard className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
                        Card via Stripe
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <dt className="shrink-0 text-muted-foreground">Reference</dt>
                      <dd className="flex min-w-0 items-center gap-1.5 font-mono text-xs">
                        <span className="truncate" title={reference}>
                          {shortReference(reference)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void copyReference(reference)}
                          aria-label="Copy payment reference"
                          className="inline-flex size-11 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 xl:size-8"
                        >
                          <Copy className="size-3.5" aria-hidden="true" />
                        </button>
                      </dd>
                    </div>
                    {matched.paidAt ? (
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-muted-foreground">Paid at</dt>
                        <dd className="text-right font-medium">{formatDateTime(matched.paidAt)}</dd>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted-foreground">Status</dt>
                      <dd className="font-medium text-success-700 dark:text-success-100">Paid</dd>
                    </div>
                  </dl>

                  <p className="mt-5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                    Verified by Stripe webhook
                  </p>
                </section>
              </div>
            </Card>

            <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              {appointment ? (
                <Link
                  href={`/dashboard/patient/appointments/${appointment._id}`}
                  className={buttonClasses({ size: "lg" })}
                >
                  View appointment
                </Link>
              ) : null}
              <Link
                href={`/dashboard/patient/payments/${matched._id}`}
                className={buttonClasses({ variant: "outline", size: "lg" })}
              >
                View receipt
              </Link>
              <Link
                href="/dashboard/patient/payments"
                className={buttonClasses({ variant: "ghost", size: "lg" })}
              >
                Payment history
              </Link>
            </div>

            <p className="mt-8 text-center text-xs leading-relaxed text-muted-foreground">
              Payment status is updated only after Stripe confirms the transaction through its
              signed webhook. Questions?{" "}
              <Link
                href="/contact"
                className="font-medium text-primary-700 underline-offset-4 hover:underline dark:text-primary-300"
              >
                Contact support
              </Link>
            </p>
          </div>
        </Container>
      </>
    );
  }

  /* ----------------------------------------------------- still confirming */
  if (isPending) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-full bg-warning-50 text-warning-700 ring-8 ring-warning-50/60 dark:bg-warning-700/20 dark:text-warning-100 dark:ring-warning-700/10">
            <Loader2 className="size-7 animate-spin" aria-hidden="true" />
          </span>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-warning-700 dark:text-warning-100">
            Confirming payment
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Waiting for Stripe confirmation
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            We&apos;ve sent you back from Stripe Checkout. A payment is recorded only after
            Stripe&apos;s signed webhook reaches CareSync — this page checks automatically and
            will never mark the appointment paid on its own.
          </p>

          {error ? (
            <p
              role="status"
              className="mt-4 rounded-lg border border-warning-500/30 bg-warning-50 p-3 text-sm leading-relaxed text-warning-800 dark:bg-warning-700/10 dark:text-warning-100"
            >
              We couldn&apos;t refresh the status just now. Retrying automatically — your payment
              will only be marked paid after CareSync receives Stripe&apos;s verified webhook.
            </p>
          ) : null}

          {pollCount >= MAX_POLL_ATTEMPTS ? (
            <p className="mt-4 rounded-lg border border-border bg-surface-muted p-4 text-sm leading-relaxed text-muted-foreground">
              This is taking longer than usual. Your payment status will update as soon as
              Stripe&apos;s webhook is processed — check again or view your payment history in a
              moment.
            </p>
          ) : null}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Button
              onClick={() => {
                setPollCount(0);
                reload();
              }}
            >
              Check status again
            </Button>
            <Link
              href="/dashboard/patient/payments"
              className={buttonClasses({ variant: "outline" })}
            >
              Payment history
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  /* -------------------------------------------------- failed / cancelled */
  if (matched && ["FAILED", "CANCELLED", "EXPIRED", "REFUNDED"].includes(matched.status)) {
    const refunded = matched.status === "REFUNDED";

    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <span
            className={
              refunded
                ? "grid size-16 place-items-center rounded-full bg-info-50 text-info-700 ring-8 ring-info-50/60 dark:bg-info-700/20 dark:text-info-100"
                : "grid size-16 place-items-center rounded-full bg-danger-50 text-danger-600 ring-8 ring-danger-50/60 dark:bg-danger-700/20 dark:text-danger-100"
            }
          >
            {refunded ? (
              <RotateCcw className="size-7" aria-hidden="true" />
            ) : (
              <CircleX className="size-7" aria-hidden="true" />
            )}
          </span>
          <p
            className={
              refunded
                ? "mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-info-700 dark:text-info-100"
                : "mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-danger-700 dark:text-danger-100"
            }
          >
            {refunded ? "Payment refunded" : "Payment not completed"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            {refunded ? "This payment was refunded" : "This payment was not completed"}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {refunded
              ? `${formatFee(matched.amount)} for ${matched.doctorName} was refunded${
                  matched.refundedAt ? ` on ${formatDateTime(matched.refundedAt)}` : ""
                }.`
              : `${matched.failureReason || "Stripe did not complete this checkout."} No payment was confirmed for this appointment.`}
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            {!refunded ? (
              <Link href={retryHref} className={buttonClasses({ size: "md" })}>
                Try payment again
              </Link>
            ) : null}
            <Link
              href="/dashboard/patient/payments"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              Payment history
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-12 sm:py-16">
      <EmptyState
        icon={LockKeyhole}
        title="We couldn't match this payment"
        description="Open your payment history to see the verified status of your transactions."
        action={
          <Link href="/dashboard/patient/payments" className={buttonClasses({ size: "md" })}>
            Payment history
          </Link>
        }
      />
    </Container>
  );
}
