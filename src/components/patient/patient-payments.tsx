"use client";

import { ReceiptText, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { PaymentStatusBadge } from "@/components/payments/payment-status-badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import type { Paginated, Payment, PaymentStatus } from "@/lib/api";
import { listMyPayments } from "@/lib/endpoints";
import { formatDateTime, formatFee } from "@/lib/format";
import { formatChargeAmount, formatDepartment, PAYMENT_STATUS_ORDER } from "@/lib/payment-status";
import { useAsyncData } from "@/lib/use-async-data";

export function PatientPayments() {
  const [status, setStatus] = useState<"" | PaymentStatus>("");
  const [page, setPage] = useState(1);

  const { data, error, isLoading, reload } = useAsyncData<Paginated<Payment>>(
    () => listMyPayments({ status: status || undefined, page, limit: 10 }),
    JSON.stringify({ status, page }),
  );

  return (
    <DashboardShell
      workspace="patient"
      title="Payment history"
      description="Every Stripe payment attempt for your appointments, with receipts for verified payments."
      actions={
        <Link href="/specialists" className={buttonClasses({ size: "md" })}>
          Book a specialist
        </Link>
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Paid, pending, failed, cancelled, expired and refunded transactions are shown separately.
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="patient-payment-status" className="text-sm text-muted-foreground">
            Status
          </label>
          <Select
            id="patient-payment-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | PaymentStatus);
              setPage(1);
            }}
            className="w-48"
          >
            <option value="">Any status</option>
            {PAYMENT_STATUS_ORDER.map((value) => (
              <option key={value} value={value}>
                {value.toLowerCase()}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error && !data ? (
        <ErrorPanel className="mt-6" message={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingPanel className="mt-6" rows={5} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={Wallet}
          title={status ? "No transactions match this status" : "No payments yet"}
          description={
            status
              ? "Try another status filter to see more of your payment history."
              : "When you pay a consultation fee through Stripe Checkout, every attempt and receipt appears here."
          }
          action={
            status ? (
              <Button variant="outline" onClick={() => setStatus("")}>
                Clear filter
              </Button>
            ) : (
              <Link href="/specialists" className={buttonClasses({ size: "md" })}>
                Find a specialist
              </Link>
            )
          }
        />
      ) : (
        <>
          <ul className="mt-6 flex flex-col gap-3">
            {data.items.map((payment) => {
              const hasReceipt = payment.status === "PAID" || payment.status === "REFUNDED";
              const canContinue = payment.status === "PENDING";

              return (
                <li key={payment._id}>
                  <article className="rounded-lg border border-border bg-surface p-5 shadow-card">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <PaymentStatusBadge status={payment.status} />
                          <span className="font-mono text-xs text-muted-foreground">
                            {payment.bookingRef}
                          </span>
                          {payment.refundRequired ? (
                            <span className="rounded-full bg-warning-50 px-2.5 py-1 text-xs font-medium text-warning-700 dark:bg-warning-700/20 dark:text-warning-100">
                              Refund required
                            </span>
                          ) : null}
                        </div>

                        <h2 className="mt-2 text-base font-semibold tracking-tight">
                          {payment.doctorName}
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {formatDepartment(payment.doctorDepartmentSlug)} ·{" "}
                          {formatDateTime(payment.appointmentScheduledAt)} ·{" "}
                          {payment.appointmentMode === "ONLINE" ? "Online video" : "In person"}
                        </p>
                        <p className="mt-2 text-sm font-medium tabular-nums">
                          {formatFee(payment.amount)}
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            · Stripe charge {formatChargeAmount(payment)}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {payment.status === "PAID" && payment.paidAt
                            ? `Paid ${formatDateTime(payment.paidAt)}`
                            : payment.status === "REFUNDED" && payment.refundedAt
                              ? `Refunded ${formatDateTime(payment.refundedAt)}`
                              : `Started ${formatDateTime(payment.createdAt)}`}
                          {payment.stripePaymentIntentId
                            ? ` · ${payment.stripePaymentIntentId}`
                            : payment.stripeSessionId
                              ? ` · ${payment.stripeSessionId}`
                              : ""}
                        </p>
                        {payment.failureReason ? (
                          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                            {payment.failureReason}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
                        {canContinue ? (
                          <Link
                            href={`/checkout?appointmentId=${payment.appointmentId}`}
                            className={buttonClasses({ size: "sm" })}
                          >
                            Continue payment
                          </Link>
                        ) : null}
                        <Link
                          href={`/dashboard/patient/payments/${payment._id}`}
                          className={buttonClasses({ variant: "outline", size: "sm" })}
                        >
                          <ReceiptText className="size-4" aria-hidden="true" />
                          {hasReceipt ? "Receipt" : "Details"}
                        </Link>
                        <Link
                          href={`/dashboard/patient/appointments/${payment.appointmentId}`}
                          className={buttonClasses({ variant: "ghost", size: "sm" })}
                        >
                          Appointment
                        </Link>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>

          {data.totalPages > 1 ? (
            <nav
              aria-label="Pagination"
              className="mt-6 flex items-center justify-between border-t border-border pt-5"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <p className="text-sm text-muted-foreground">
                Page {data.page} of {data.totalPages}
              </p>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </DashboardShell>
  );
}
