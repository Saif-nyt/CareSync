"use client";

import { ArrowLeft, FileDown, Printer, ReceiptText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Logo } from "@/components/common/logo";
import { PaymentStatusBadge } from "@/components/payments/payment-status-badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { ErrorPanel } from "@/components/dashboard/panel-states";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/providers/toast-provider";
import type { Payment } from "@/lib/api";
import { downloadPaymentInvoice, getPayment } from "@/lib/endpoints";
import { formatDateTime, formatFee } from "@/lib/format";
import { formatChargeAmount, formatDepartment, PAYMENT_STATUS } from "@/lib/payment-status";
import { useAuth } from "@/lib/session";
import { useAsyncData } from "@/lib/use-async-data";

function ReceiptSkeleton() {
  return (
    <Container className="py-10 sm:py-14">
      <div className="mx-auto flex max-w-3xl flex-col gap-4" aria-busy="true">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-96 w-full rounded-lg" />
      </div>
    </Container>
  );
}

function formatMinor(amountMinor: number, currency: string): string {
  const code = currency.toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(
      amountMinor / 100,
    );
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${code}`;
  }
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? "break-all text-right font-mono text-xs" : "text-right text-sm font-medium"}>
        {value}
      </dd>
    </div>
  );
}

/** Printable payment receipt / transaction summary for one payment. */
export function PaymentReceipt({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const { isPending: isAuthPending, isAuthenticated } = useAuth();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  async function onDownloadPdf() {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      const { blob, filename } = await downloadPaymentInvoice(paymentId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename || `CareSync-Invoice-${paymentId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast({ tone: "success", title: "Invoice downloaded", description: "Your PDF invoice has been saved." });
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not download the invoice",
        description: cause instanceof Error ? cause.message : "Please try again in a moment.",
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  const { data: payment, error, isLoading, reload } = useAsyncData<Payment>(
    () => getPayment(paymentId),
    `payment-receipt:${paymentId}`,
    { enabled: isAuthenticated },
  );

  useEffect(() => {
    if (isAuthPending || isAuthenticated) return;
    const next = `/dashboard/patient/payments/${paymentId}`;
    router.replace(`/login?next=${encodeURIComponent(next)}`);
  }, [isAuthPending, isAuthenticated, paymentId, router]);

  if (isAuthPending || !isAuthenticated) return <ReceiptSkeleton />;
  if (isLoading && !payment) return <ReceiptSkeleton />;

  if (error && !payment) {
    return (
      <Container className="py-10 sm:py-14">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          <Link
            href="/dashboard/patient/payments"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground xl:min-h-0"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Payment history
          </Link>
          <ErrorPanel message={error} onRetry={reload} />
        </div>
      </Container>
    );
  }

  if (!payment) return <ReceiptSkeleton />;

  const paid = payment.status === "PAID";
  const refunded = payment.status === "REFUNDED";
  const hasReceipt = paid || refunded;
  const presentation = PAYMENT_STATUS[payment.status];
  const chargeDiffers =
    payment.chargeCurrency.toLowerCase() !== payment.currency.toLowerCase() || payment.fxRate !== 1;
  const refundMinor = payment.refundedAmountMinor ?? payment.chargeAmountMinor;
  const reference = payment.stripePaymentIntentId || payment.stripeSessionId || payment._id;

  return (
    <Container className="py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href="/dashboard/patient/payments"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground xl:min-h-0"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Payment history
          </Link>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button variant="outline" size="sm" onClick={() => void onDownloadPdf()} disabled={isDownloadingPdf}>
              <FileDown className="size-4" aria-hidden="true" />
              {isDownloadingPdf ? "Preparing PDF…" : "Download PDF invoice"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden="true" />
              Print / save as PDF
            </Button>
          </div>
        </div>

        <Card className="mt-4 overflow-hidden print:border-0 print:shadow-none">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
              <div>
                <Logo />
                <h1 className="mt-5 text-2xl font-semibold tracking-tight">
                  {hasReceipt ? "Payment receipt" : "Payment summary"}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {hasReceipt
                    ? "Recorded by CareSync after Stripe verified the transaction via webhook."
                    : "This transaction is not paid — this is not a payment receipt."}
                </p>
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end">
                <PaymentStatusBadge status={payment.status} />
                <p className="font-mono text-xs text-muted-foreground">{payment.bookingRef}</p>
                <p className="text-xs text-muted-foreground">
                  Issued {formatDateTime(payment.paidAt ?? payment.createdAt)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 border-b border-border py-6 sm:grid-cols-2">
              <section aria-labelledby="receipt-billed-to">
                <h2
                  id="receipt-billed-to"
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                >
                  Billed to
                </h2>
                <p className="mt-2 text-sm font-semibold">{payment.patientName}</p>
                {payment.patientEmail ? (
                  <p className="mt-0.5 break-all text-sm text-muted-foreground">
                    {payment.patientEmail}
                  </p>
                ) : null}
              </section>

              <section aria-labelledby="receipt-appointment">
                <h2
                  id="receipt-appointment"
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                >
                  Appointment
                </h2>
                <p className="mt-2 text-sm font-semibold">{payment.doctorName}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {formatDepartment(payment.doctorDepartmentSlug)}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatDateTime(payment.appointmentScheduledAt)} –{" "}
                  {new Date(payment.appointmentEndAt).toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  · {payment.appointmentMode === "ONLINE" ? "Online video" : "In person"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Booking reference{" "}
                  <span className="font-mono text-xs font-medium text-foreground">
                    {payment.bookingRef}
                  </span>
                </p>
              </section>
            </div>

            <section aria-labelledby="receipt-charges" className="border-b border-border py-6">
              <h2
                id="receipt-charges"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
              >
                Charges
              </h2>

              <dl className="mt-4 flex flex-col gap-3 text-sm">
                <div className="flex items-start justify-between gap-6">
                  <div>
                    <dt className="font-medium">Consultation — {payment.doctorName}</dt>
                    <dd className="mt-0.5 text-xs text-muted-foreground">
                      {payment.bookingRef} · {formatDepartment(payment.doctorDepartmentSlug)}
                    </dd>
                  </div>
                  <dd className="shrink-0 font-medium tabular-nums">{formatFee(payment.amount)}</dd>
                </div>

                <div className="flex items-start justify-between gap-6">
                  <div>
                    <dt className="font-medium">Charged through Stripe</dt>
                    <dd className="mt-0.5 text-xs text-muted-foreground">
                      {chargeDiffers
                        ? `Converted from ${formatFee(payment.amount)} at 1 ${payment.chargeCurrency.toUpperCase()} = ${payment.fxRate} BDT`
                        : "Charged in the platform currency"}
                    </dd>
                  </div>
                  <dd className="shrink-0 font-medium tabular-nums">
                    {formatChargeAmount(payment)}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      {payment.chargeCurrency.toUpperCase()}
                    </span>
                  </dd>
                </div>

                <div className="flex items-baseline justify-between gap-6 border-t border-border pt-3">
                  <dt className="text-base font-semibold">
                    {paid ? "Total paid" : refunded ? "Total refunded" : "Total charged"}
                  </dt>
                  <dd className="text-lg font-semibold tabular-nums">
                    {paid
                      ? formatChargeAmount(payment)
                      : refunded
                        ? formatMinor(refundMinor, payment.chargeCurrency)
                        : `${formatMinor(0, payment.chargeCurrency)} — not paid`}
                  </dd>
                </div>
              </dl>
            </section>

            <section aria-labelledby="receipt-details" className="py-6">
              <h2
                id="receipt-details"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
              >
                Transaction details
              </h2>
              <dl className="mt-4 flex flex-col gap-2.5">
                <Row label="Status" value={presentation.label} />
                <Row label="Payment method" value="Card via Stripe Checkout" />
                <Row label="Reference" value={reference} mono />
                {payment.stripeSessionId ? (
                  <Row label="Stripe Checkout Session" value={payment.stripeSessionId} mono />
                ) : null}
                {payment.stripePaymentIntentId ? (
                  <Row label="Stripe PaymentIntent" value={payment.stripePaymentIntentId} mono />
                ) : null}
                {payment.paidAt ? <Row label="Paid at" value={formatDateTime(payment.paidAt)} /> : null}
                {payment.refundedAt ? (
                  <Row label="Refunded at" value={formatDateTime(payment.refundedAt)} />
                ) : null}
                {payment.stripeRefundId ? (
                  <Row label="Stripe refund" value={payment.stripeRefundId} mono />
                ) : null}
                {payment.failureReason && !hasReceipt ? (
                  <Row label="Reason" value={payment.failureReason} />
                ) : null}
              </dl>
            </section>

            <div className="border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
              <p>
                CareSync records a payment only after Stripe confirms it through a signed webhook.
                Questions about this payment?{" "}
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center font-medium text-primary-700 underline-offset-4 hover:underline xl:min-h-0 dark:text-primary-300"
                >
                  Contact support
                </Link>
                .
              </p>
            </div>
          </div>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground print:hidden">
          Need the appointment details?{" "}
          <Link
            href={`/dashboard/patient/appointments/${payment.appointmentId}`}
            className={`${buttonClasses({ variant: "ghost", size: "sm" })} h-11 px-2 align-baseline sm:h-auto sm:px-1 sm:py-0`}
          >
            <ReceiptText className="size-3.5" aria-hidden="true" />
            Open appointment
          </Link>
        </p>
      </div>
    </Container>
  );
}
