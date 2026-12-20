"use client";

import { ReceiptText, Search } from "lucide-react";
import { useState } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { PaymentStatusBadge } from "@/components/payments/payment-status-badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import type { Paginated, Payment, PaymentStatus } from "@/lib/api";
import { listAllPayments } from "@/lib/endpoints";
import { formatDateTime, formatFee } from "@/lib/format";
import { formatChargeAmount, formatDepartment, PAYMENT_STATUS_ORDER } from "@/lib/payment-status";
import { useAsyncData } from "@/lib/use-async-data";

/** Admin transaction audit — every Stripe payment attempt across CareSync. */
export function AdminPayments() {
  const [status, setStatus] = useState<"" | PaymentStatus>("");
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const { data, error, isLoading, reload } = useAsyncData<Paginated<Payment>>(
    () =>
      listAllPayments({
        status: status || undefined,
        q: query || undefined,
        page,
        limit: 10,
      }),
    JSON.stringify({ status, query, page }),
  );

  return (
    <DashboardShell
      workspace="admin"
      title="Transactions"
      description="Every Stripe payment record across CareSync — pending, paid, failed, cancelled, expired and refunded."
    >
      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(queryInput.trim());
          setPage(1);
        }}
      >
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="admin-payment-search" className="text-sm font-medium">
            Search transactions
          </label>
          <div className="flex gap-2">
            <Input
              id="admin-payment-search"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              placeholder="Booking ref, patient, doctor or Stripe ID"
              className="sm:max-w-md"
            />
            <Button type="submit" variant="outline">
              <Search className="size-4" aria-hidden="true" />
              Search
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="admin-payment-status" className="text-sm text-muted-foreground">
            Status
          </label>
          <Select
            id="admin-payment-status"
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
      </form>

      {error && !data ? (
        <ErrorPanel className="mt-6" message={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingPanel className="mt-6" rows={5} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={ReceiptText}
          title="No transactions found"
          description={
            query || status
              ? "No payment records match these filters. Try clearing the search or choosing another status."
              : "Payment records appear here as soon as a patient starts a Stripe Checkout session."
          }
          action={
            query || status ? (
              <Button
                variant="outline"
                onClick={() => {
                  setQueryInput("");
                  setQuery("");
                  setStatus("");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <p className="mt-6 text-sm text-muted-foreground">
            Showing {data.items.length} of {data.total} transaction{data.total === 1 ? "" : "s"}.
          </p>

          <div className="mt-3 overflow-x-auto rounded-lg border border-border bg-surface shadow-card">
            <table className="w-full min-w-[54rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-muted text-xs uppercase tracking-[0.08em] text-muted-foreground">
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Booking
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Patient
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Practitioner
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((payment) => (
                  <tr key={payment._id} className="border-b border-border align-top last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-medium">{payment.bookingRef}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDateTime(payment.appointmentScheduledAt)} ·{" "}
                        {payment.appointmentMode === "ONLINE" ? "Online" : "In person"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Created {formatDateTime(payment.createdAt)}
                      </p>
                      <p
                        className="mt-1 max-w-[15rem] truncate font-mono text-[11px] text-muted-foreground"
                        title={payment.stripePaymentIntentId || payment.stripeSessionId || payment._id}
                      >
                        {payment.stripePaymentIntentId || payment.stripeSessionId || payment._id}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{payment.patientName}</p>
                      {payment.patientEmail ? (
                        <p className="mt-0.5 break-all text-xs text-muted-foreground">
                          {payment.patientEmail}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{payment.doctorName}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDepartment(payment.doctorDepartmentSlug)}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                      <p>{formatFee(payment.amount)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Charged {formatChargeAmount(payment)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {payment.chargeCurrency.toUpperCase() === payment.currency.toUpperCase() &&
                        payment.fxRate === 1
                          ? "1:1 · no FX conversion"
                          : `${payment.chargeCurrency.toUpperCase()} · 1 ${payment.chargeCurrency.toUpperCase()} = ${payment.fxRate} BDT`}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PaymentStatusBadge status={payment.status} />
                        {payment.refundRequired ? (
                          <span className="rounded-full bg-warning-50 px-2.5 py-1 text-xs font-medium text-warning-700 dark:bg-warning-700/20 dark:text-warning-100">
                            Refund required
                          </span>
                        ) : null}
                      </div>
                      {payment.paidAt ? (
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          Paid {formatDateTime(payment.paidAt)}
                        </p>
                      ) : null}
                      {payment.refundedAt ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Refunded {formatDateTime(payment.refundedAt)}
                        </p>
                      ) : null}
                      {payment.failureReason ? (
                        <p className="mt-1 max-w-[14rem] text-xs leading-relaxed text-muted-foreground">
                          {payment.failureReason}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 ? (
            <nav
              aria-label="Pagination"
              className="mt-5 flex items-center justify-between border-t border-border pt-5"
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
