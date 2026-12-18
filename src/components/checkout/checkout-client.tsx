"use client";

import {
  CircleAlert,
  CircleCheck,
  CreditCard,
  Info,
  Loader2,
  LockKeyhole,
  ReceiptText,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { CheckoutStepper } from "@/components/checkout/checkout-stepper";
import { OrderSummary } from "@/components/checkout/order-summary";
import { PaymentStatusBadge } from "@/components/payments/payment-status-badge";
import { useToast } from "@/components/providers/toast-provider";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { AppointmentPaymentsResponse, Payment } from "@/lib/api";
import { createPaymentCheckout, getAppointmentPayments } from "@/lib/endpoints";
import { formatDateTime, formatFee } from "@/lib/format";
import {
  canPayAppointment,
  formatChargeAmount,
  paymentActionLabel,
} from "@/lib/payment-status";
import { useAuth } from "@/lib/session";
import { describeError, useAsyncData } from "@/lib/use-async-data";

export function CheckoutSkeleton() {
  return (
    <div
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-8"
      aria-busy="true"
      aria-label="Loading checkout"
    >
      <div className="order-2 flex flex-col gap-6 lg:order-1">
        {[0, 1].map((key) => (
          <Card key={key}>
            <CardContent className="flex flex-col gap-4 p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-md" />
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-56 max-w-full" />
                </div>
              </div>
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-12 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="order-1 lg:order-2">
        <Card>
          <CardContent className="flex flex-col gap-4 p-5">
            <Skeleton className="h-4 w-32" />
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AttemptsCard({ items }: { items: Payment[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment attempts</CardTitle>
        <CardDescription>
          Every Stripe Checkout session started for this appointment.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {items.map((item) => {
            const hasReceipt = item.status === "PAID" || item.status === "REFUNDED";
            return (
              <li
                key={item._id}
                className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <PaymentStatusBadge status={item.status} />
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(item.paidAt ?? item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium tabular-nums">
                    {formatFee(item.amount)}
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      · Stripe charge {formatChargeAmount(item)}
                    </span>
                  </p>
                  {item.failureReason ? (
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {item.failureReason}
                    </p>
                  ) : null}
                </div>
                <Link
                  href={`/dashboard/patient/payments/${item._id}`}
                  className={buttonClasses({
                    variant: "outline",
                    size: "sm",
                    className: "self-start sm:self-center",
                  })}
                >
                  {hasReceipt ? "Receipt" : "Details"}
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

/**
 * Checkout backed by the CareSync payments API.
 *
 * The page never renders card fields itself: pressing Pay asks the API to
 * create (or resume) a Stripe Checkout Session for the appointment, then
 * redirects to Stripe's hosted page. Payment status is only ever updated by
 * Stripe's verified webhook — returning to the success page does not mark
 * anything as paid.
 */
export function CheckoutClient({ appointmentId }: { appointmentId: string | null }) {
  const { toast } = useToast();
  const { user, isPending: isAuthPending, isAuthenticated } = useAuth();
  const [isStarting, setIsStarting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data,
    error,
    isLoading,
    reload,
  } = useAsyncData<AppointmentPaymentsResponse>(
    () => getAppointmentPayments(appointmentId as string),
    `checkout:${appointmentId ?? "none"}`,
    { enabled: Boolean(appointmentId) && isAuthenticated && user?.role === "USER" },
  );

  const appointment = data?.appointment ?? null;
  const latest = data?.latest ?? null;
  const items = data?.items ?? [];
  const paidPayment = items.find((item) => item.status === "PAID") ?? null;

  const isPaid = appointment?.paymentStatus === "PAID";
  const isRefunded = appointment?.paymentStatus === "REFUNDED";
  const payable = appointment ? canPayAppointment(appointment) : false;

  async function startPayment() {
    if (!appointmentId || isStarting) return;

    setIsStarting(true);
    setActionError(null);

    try {
      const session = await createPaymentCheckout(appointmentId);
      // Hand off to Stripe's hosted checkout; the button stays busy while navigating.
      window.location.assign(session.url);
    } catch (cause) {
      setIsStarting(false);
      const message = describeError(cause);
      setActionError(message);
      toast({ tone: "error", title: "Could not start secure payment", description: message });
      reload();
    }
  }

  return (
    <>
      <div className="border-b border-border bg-surface-muted">
        <Container className="py-7 sm:py-10">
          <CheckoutStepper current="payment" />
          <div className="mt-6 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-700 dark:text-primary-300">
              Secure checkout
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              {appointment ? "Complete your booking" : "Checkout"}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              {appointment
                ? `Review your appointment and pay ${formatFee(appointment.fee)} through Stripe to confirm your ${
                    appointment.mode === "ONLINE"
                      ? "online video consultation"
                      : "in-person visit"
                  } with ${appointment.doctorName}.`
                : "Pay your consultation fee securely through Stripe Checkout."}
            </p>
          </div>
        </Container>
      </div>

      <Container className="py-8 sm:py-12">
        {!appointmentId ? (
          <EmptyState
            icon={ReceiptText}
            title="No appointment selected"
            description="Checkout opens from a booked appointment. Open one of your appointments to pay its consultation fee."
            action={
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  href="/dashboard/patient/appointments"
                  className={buttonClasses({ size: "md" })}
                >
                  My appointments
                </Link>
                <Link
                  href="/specialists"
                  className={buttonClasses({ variant: "outline", size: "md" })}
                >
                  Find a specialist
                </Link>
              </div>
            }
          />
        ) : isAuthPending ? (
          <CheckoutSkeleton />
        ) : !isAuthenticated ? (
          <EmptyState
            icon={LockKeyhole}
            title="Sign in to pay"
            description="For your security, sign in with the patient account that booked this appointment."
            action={
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  href={`/login?next=${encodeURIComponent(`/checkout?appointmentId=${appointmentId}`)}`}
                  className={buttonClasses({ size: "md" })}
                >
                  Sign in
                </Link>
                <Link
                  href={`/register?next=${encodeURIComponent(`/checkout?appointmentId=${appointmentId}`)}`}
                  className={buttonClasses({ variant: "outline", size: "md" })}
                >
                  Create an account
                </Link>
              </div>
            }
          />
        ) : user?.role !== "USER" ? (
          <EmptyState
            icon={ShieldAlert}
            title="Patient accounts only"
            description="Only the patient who owns an appointment can pay for it. Sign in with the patient account that booked this consultation."
            action={
              <Link href="/dashboard" className={buttonClasses({ size: "md" })}>
                Go to dashboard
              </Link>
            }
          />
        ) : isLoading && !data ? (
          <CheckoutSkeleton />
        ) : error && !data ? (
          <EmptyState
            icon={TriangleAlert}
            title="We couldn't load this appointment"
            description={error}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" onClick={reload}>
                  Try again
                </Button>
                <Link
                  href="/dashboard/patient/appointments"
                  className={buttonClasses({ variant: "ghost" })}
                >
                  My appointments
                </Link>
              </div>
            }
          />
        ) : appointment && data ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-8">
            <div className="order-2 flex min-w-0 flex-col gap-6 lg:order-1">
              <Card>
                <CardHeader className="flex-row items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                    <CreditCard className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <CardTitle>Payment</CardTitle>
                    <CardDescription>
                      Processed securely by Stripe. Card details never reach CareSync servers.
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-5">
                  {isPaid && paidPayment ? (
                    <div className="rounded-lg border border-success-500/30 bg-success-50 p-4 dark:bg-success-700/10">
                      <div className="flex items-start gap-3">
                        <CircleCheck
                          className="mt-0.5 size-5 shrink-0 text-success-600 dark:text-success-300"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-success-700 dark:text-success-100">
                            Payment received
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-success-700/90 dark:text-success-100/90">
                            {formatFee(paidPayment.amount)} paid via Stripe
                            {paidPayment.paidAt
                              ? ` on ${formatDateTime(paidPayment.paidAt)}`
                              : ""}
                            .
                          </p>
                          <p className="mt-1 break-all text-xs text-success-700/80 dark:text-success-100/80">
                            Reference {paidPayment.bookingRef}
                            {paidPayment.stripePaymentIntentId
                              ? ` · ${paidPayment.stripePaymentIntentId}`
                              : ""}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Link
                              href={`/dashboard/patient/payments/${paidPayment._id}`}
                              className={buttonClasses({ variant: "outline", size: "sm" })}
                            >
                              View receipt
                            </Link>
                            <Link
                              href={`/dashboard/patient/appointments/${appointment._id}`}
                              className={buttonClasses({ variant: "ghost", size: "sm" })}
                            >
                              View appointment
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {!isPaid && latest?.status === "FAILED" ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-danger-500/30 bg-danger-50 p-4 text-sm text-danger-700 dark:bg-danger-700/10 dark:text-danger-100"
                    >
                      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">Your last payment attempt failed</p>
                        <p className="mt-1 leading-relaxed">
                          {latest.failureReason ||
                            "The payment was not completed. You have not been charged for this attempt."}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {!isPaid && (latest?.status === "EXPIRED" || latest?.status === "CANCELLED") ? (
                    <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted p-4 text-sm">
                      <Info
                        className="mt-0.5 size-4 shrink-0 text-ink-500"
                        aria-hidden="true"
                      />
                      <p className="leading-relaxed text-muted-foreground">
                        {latest.status === "EXPIRED"
                          ? "Your previous checkout session expired before payment was completed."
                          : "Your previous checkout was cancelled before payment was completed."}{" "}
                        No payment was confirmed for that attempt.
                      </p>
                    </div>
                  ) : null}

                  {!isPaid && isRefunded ? (
                    <div className="flex items-start gap-2.5 rounded-lg border border-info-500/25 bg-info-50 p-4 text-sm text-info-700 dark:bg-info-700/10 dark:text-info-100">
                      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <p className="leading-relaxed">
                        A previous payment for this appointment was refunded. You can pay again if
                        the appointment is still upcoming.
                      </p>
                    </div>
                  ) : null}

                  {payable ? (
                    <>
                      <div className="rounded-lg border border-border bg-surface-muted p-4 text-sm">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">Amount due</span>
                          <span className="text-lg font-semibold tabular-nums">
                            {formatFee(appointment.fee)}
                          </span>
                        </div>
                        {data.chargePreview &&
                        (data.chargePreview.currency.toLowerCase() !== "bdt" ||
                          data.chargePreview.fxRate !== 1) ? (
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                            Stripe will charge{" "}
                            {formatPreviewCharge(
                              data.chargePreview.amountMinor,
                              data.chargePreview.currency,
                            )}{" "}
                            (1 {data.chargePreview.currency.toUpperCase()} ={" "}
                            {data.chargePreview.fxRate} BDT).
                          </p>
                        ) : null}
                      </div>

                      {actionError ? (
                        <div
                          role="alert"
                          className="flex items-start gap-2.5 rounded-lg border border-danger-500/30 bg-danger-50 p-4 text-sm text-danger-700 dark:bg-danger-700/10 dark:text-danger-100"
                        >
                          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                          <p className="leading-relaxed">{actionError}</p>
                        </div>
                      ) : null}

                      <Button
                        size="lg"
                        className="w-full"
                        onClick={() => void startPayment()}
                        disabled={isStarting}
                        aria-busy={isStarting}
                      >
                        {isStarting ? (
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <LockKeyhole className="size-4" aria-hidden="true" />
                        )}
                        {isStarting
                          ? "Redirecting to Stripe…"
                          : `${paymentActionLabel(appointment)} · ${formatFee(appointment.fee)}`}
                      </Button>

                      <p className="text-center text-xs leading-relaxed text-muted-foreground">
                        You&apos;ll be redirected to Stripe&apos;s secure hosted checkout to enter
                        your card details. Payment is confirmed only after Stripe verifies it.
                      </p>
                    </>
                  ) : !isPaid ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {appointment.status === "CANCELLED"
                        ? "This appointment was cancelled, so online payment is closed."
                        : "This appointment is not eligible for online payment right now."}{" "}
                      <Link
                        href={`/dashboard/patient/appointments/${appointment._id}`}
                        className="font-medium text-primary-700 underline-offset-4 hover:underline dark:text-primary-300"
                      >
                        View appointment
                      </Link>
                    </p>
                  ) : null}
                </CardContent>
              </Card>

              {items.length > 0 ? <AttemptsCard items={items} /> : null}
            </div>

            <aside
              className="order-1 min-w-0 lg:order-2 lg:sticky lg:top-24"
              aria-label="Order summary"
            >
              <OrderSummary appointment={appointment} chargePreview={data.chargePreview} />
            </aside>
          </div>
        ) : null}
      </Container>
    </>
  );
}

function formatPreviewCharge(amountMinor: number, currency: string): string {
  const code = currency.toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(
      amountMinor / 100,
    );
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${code}`;
  }
}
