"use client";

import {
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileText,
  MapPin,
  Pill,
  ReceiptText,
  Star,
  Video,
  Wallet,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AppointmentStatusBadge } from "@/components/dashboard/appointment-status-badge";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { StarRating } from "@/components/common/star-rating";
import {
  AppointmentPaymentBadge,
  PaymentStatusBadge,
} from "@/components/payments/payment-status-badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Select, Textarea } from "@/components/ui/input";
import type {
  Appointment,
  ClinicalRecord,
  Payment,
  Prescription,
  Review,
} from "@/lib/api";
import { APPOINTMENT_STATUS, canPatientCancel } from "@/lib/appointment-status";
import {
  cancelAppointment,
  createReview,
  getAppointment,
  getAppointmentPayments,
  getAppointmentRecords,
  getDoctorReviews,
} from "@/lib/endpoints";
import { formatDate, formatDateTime, formatFee } from "@/lib/format";
import {
  canPayAppointment,
  formatChargeAmount,
  paymentActionLabel,
} from "@/lib/payment-status";
import { describeError, useAsyncData } from "@/lib/use-async-data";

interface DetailData {
  appointment: Appointment;
  records: { records: ClinicalRecord[]; prescriptions: Prescription[] };
  reviews: Review[];
  payments: Payment[];
}

const cancelledByLabels: Record<string, string> = {
  PATIENT: "cancelled by you",
  OPERATOR: "cancelled by the practitioner",
  ADMIN: "cancelled by an administrator",
};

export function PatientAppointmentDetail({ appointmentId }: { appointmentId: string }) {
  const { toast } = useToast();

  const { data, error, isLoading, reload, setData } = useAsyncData<DetailData>(
    async () => {
      const appointment = await getAppointment(appointmentId);
      const [records, reviews, paymentData] = await Promise.all([
        getAppointmentRecords(appointmentId),
        getDoctorReviews(appointment.doctorId).catch(() => ({ items: [] as Review[] })),
        getAppointmentPayments(appointmentId).catch(() => null),
      ]);
      return {
        appointment,
        records,
        reviews: reviews.items,
        payments: paymentData?.items ?? [],
      };
    },
    `patient-appointment:${appointmentId}`,
  );

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);

  const appointment = data?.appointment ?? null;

  async function onCancel() {
    if (!appointment) return;

    if (cancelReason.trim().length < 3) {
      setCancelError("Please add a short reason (at least 3 characters).");
      return;
    }

    setIsCancelling(true);
    setCancelError(null);
    try {
      const updated = await cancelAppointment(appointment._id, cancelReason.trim());
      setData((current) => (current ? { ...current, appointment: updated } : current));
      setCancelOpen(false);
      setCancelReason("");
      toast({
        tone: "success",
        title: "Appointment cancelled",
        description: "The slot has been released for other patients.",
      });
    } catch (cause) {
      const message = describeError(cause);
      setCancelError(message);
      toast({ tone: "error", title: "Could not cancel the appointment", description: message });
    } finally {
      setIsCancelling(false);
    }
  }

  async function onSubmitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!appointment) return;

    if (comment.trim().length < 10) {
      setReviewError("Please write at least 10 characters about your consultation.");
      return;
    }

    setIsReviewing(true);
    setReviewError(null);
    try {
      const review = await createReview({
        appointmentId: appointment._id,
        rating: Number(rating),
        comment: comment.trim(),
      });
      setData((current) => (current ? { ...current, reviews: [review, ...current.reviews] } : current));
      setComment("");
      toast({ tone: "success", title: "Review submitted", description: "Thank you for your feedback." });
    } catch (cause) {
      const message = describeError(cause);
      setReviewError(message);
      toast({ tone: "error", title: "Could not submit your review", description: message });
    } finally {
      setIsReviewing(false);
    }
  }

  const myReview = appointment
    ? data?.reviews.find((review) => review.appointmentId === appointment._id) ?? null
    : null;

  return (
    <DashboardShell
      workspace="patient"
      title="Appointment details"
      description="Status, consultation notes, prescriptions and cancellation for this appointment."
      actions={
        <Link
          href="/dashboard/patient/appointments"
          className={buttonClasses({ variant: "outline", size: "md" })}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All appointments
        </Link>
      }
    >
      {isLoading && !data ? (
        <LoadingPanel rows={3} />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : data && appointment ? (
        <div className="flex flex-col gap-6">
          <Card>
            <CardContent className="p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <AppointmentStatusBadge status={appointment.status} />
                    <span className="text-xs text-muted-foreground">
                      {APPOINTMENT_STATUS[appointment.status].description}
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-semibold tracking-tight">
                    {appointment.doctorName}
                  </h2>
                  <Link
                    href={`/specialists/${appointment.doctorId}`}
                    className="mt-1 inline-flex min-h-11 items-center text-sm text-primary-700 underline-offset-4 hover:underline xl:min-h-0 dark:text-primary-400"
                  >
                    View specialist profile
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start">
                  {canPayAppointment(appointment) ? (
                    <Link
                      href={`/checkout?appointmentId=${appointment._id}`}
                      className={buttonClasses({ size: "md" })}
                    >
                      <CreditCard className="size-4" aria-hidden="true" />
                      {paymentActionLabel(appointment)}
                    </Link>
                  ) : null}
                  {canPatientCancel(appointment.status) ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setCancelReason("");
                        setCancelError(null);
                        setCancelOpen(true);
                      }}
                      className="text-danger-700 dark:text-danger-300"
                    >
                      <XCircle className="size-4" aria-hidden="true" />
                      Cancel appointment
                    </Button>
                  ) : null}
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    <CalendarClock className="size-3.5" aria-hidden="true" />
                    Scheduled
                  </dt>
                  <dd className="mt-2 text-sm font-medium">{formatDateTime(appointment.scheduledAt)}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    {appointment.mode === "ONLINE" ? (
                      <Video className="size-3.5" aria-hidden="true" />
                    ) : (
                      <MapPin className="size-3.5" aria-hidden="true" />
                    )}
                    Mode
                  </dt>
                  <dd className="mt-2 text-sm font-medium">
                    {appointment.mode === "ONLINE" ? "Online video consultation" : "In-person visit"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Consultation fee
                  </dt>
                  <dd className="mt-2 text-sm font-medium">{formatFee(appointment.fee)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Payment
                  </dt>
                  <dd className="mt-2">
                    <AppointmentPaymentBadge status={appointment.paymentStatus} />
                  </dd>
                </div>
              </dl>

              {appointment.reason ? (
                <div className="mt-5 rounded-md bg-surface-muted p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Your stated reason
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed">{appointment.reason}</p>
                </div>
              ) : null}

              {appointment.status === "CANCELLED" ? (
                <div className="mt-5 rounded-md border border-danger-500/30 bg-danger-50 p-4 dark:bg-danger-700/10">
                  <p className="text-sm font-medium text-danger-700 dark:text-danger-100">
                    This appointment was{" "}
                    {appointment.cancelledBy
                      ? cancelledByLabels[appointment.cancelledBy] ?? "cancelled"
                      : "cancelled"}
                    {appointment.cancellationReason ? `: ${appointment.cancellationReason}` : "."}
                  </p>
                </div>
              ) : null}

            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <Wallet className="size-4 text-primary-600" aria-hidden="true" />
                Payment
              </CardTitle>
              <AppointmentPaymentBadge status={appointment.paymentStatus} />
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <dl className="grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Consultation fee
                  </dt>
                  <dd className="mt-2 text-sm font-medium">{formatFee(appointment.fee)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Amount paid
                  </dt>
                  <dd className="mt-2 text-sm font-medium">
                    {appointment.amountPaid != null ? formatFee(appointment.amountPaid) : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Payment reference
                  </dt>
                  <dd className="mt-2 break-all font-mono text-xs font-medium">
                    {appointment.paymentReference ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Paid at
                  </dt>
                  <dd className="mt-2 text-sm font-medium">
                    {appointment.paidAt ? formatDateTime(appointment.paidAt) : "—"}
                  </dd>
                </div>
              </dl>

              {data.payments.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-5 text-sm text-muted-foreground">
                  No payment has been started for this appointment yet. Use the payment button above
                  to pay the consultation fee through Stripe Checkout.
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {data.payments.map((payment) => {
                    const hasReceipt = payment.status === "PAID" || payment.status === "REFUNDED";
                    return (
                      <li
                        key={payment._id}
                        className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <PaymentStatusBadge status={payment.status} />
                            <span className="text-xs text-muted-foreground">
                              {formatDateTime(payment.paidAt ?? payment.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-medium tabular-nums">
                            {formatFee(payment.amount)}
                            <span className="font-normal text-muted-foreground">
                              {" "}
                              · Stripe charge {formatChargeAmount(payment)}
                            </span>
                          </p>
                          {payment.failureReason ? (
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                              {payment.failureReason}
                            </p>
                          ) : null}
                        </div>
                        <Link
                          href={`/dashboard/patient/payments/${payment._id}`}
                          className={buttonClasses({
                            variant: "outline",
                            size: "sm",
                            className: "self-start sm:self-center",
                          })}
                        >
                          <ReceiptText className="size-4" aria-hidden="true" />
                          {hasReceipt ? "Receipt" : "Details"}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {canPayAppointment(appointment) ? (
                  <Link
                    href={`/checkout?appointmentId=${appointment._id}`}
                    className={buttonClasses({ size: "md" })}
                  >
                    <CreditCard className="size-4" aria-hidden="true" />
                    {paymentActionLabel(appointment)}
                  </Link>
                ) : null}
                <Link
                  href="/dashboard/patient/payments"
                  className={buttonClasses({ variant: "ghost", size: "md" })}
                >
                  Payment history
                </Link>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Online card payments are processed securely by Stripe. Payment status is updated
                only after Stripe verifies the transaction through its signed webhook.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="size-4 text-primary-600" aria-hidden="true" />
                Consultation notes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.records.records.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-5 text-sm text-muted-foreground">
                  No consultation notes have been recorded for this appointment yet. Notes appear
                  here after the practitioner completes the consultation and records them.
                </p>
              ) : (
                <ul className="flex flex-col gap-4">
                  {data.records.records.map((record) => (
                    <li key={record._id} className="rounded-lg border border-border p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold">Diagnosis: {record.diagnosis}</p>
                        <span className="text-xs text-muted-foreground">
                          {record.doctorName} · {formatDate(record.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                        {record.notes}
                      </p>
                      {record.followUp ? (
                        <p className="mt-3 rounded-md bg-surface-muted p-3 text-sm">
                          <span className="font-medium">Follow-up: </span>
                          {record.followUp}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pill className="size-4 text-primary-600" aria-hidden="true" />
                Prescriptions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.records.prescriptions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-5 text-sm text-muted-foreground">
                  No prescription has been issued for this appointment. Prescriptions appear here once
                  the treating practitioner adds them.
                </p>
              ) : (
                <ul className="flex flex-col gap-4">
                  {data.records.prescriptions.map((prescription) => (
                    <li key={prescription._id} className="rounded-lg border border-border p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold">Prescription</p>
                        <span className="text-xs text-muted-foreground">
                          {prescription.doctorName} · {formatDate(prescription.createdAt)}
                        </span>
                      </div>
                      <ul className="mt-3 flex flex-col gap-2">
                        {prescription.items.map((item, index) => (
                          <li key={index} className="rounded-md bg-surface-muted p-3 text-sm">
                            <p className="font-medium">{item.medicine}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {item.dosage} · {item.duration}
                              {item.instructions ? ` · ${item.instructions}` : ""}
                            </p>
                          </li>
                        ))}
                      </ul>
                      {prescription.advice ? (
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                          <span className="font-medium text-foreground">Advice: </span>
                          {prescription.advice}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {appointment.status === "COMPLETED" ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="size-4 text-primary-600" aria-hidden="true" />
                  Your review
                </CardTitle>
              </CardHeader>
              <CardContent>
                {myReview ? (
                  <div>
                    <StarRating value={myReview.rating} size="md" />
                    <p className="mt-3 text-sm leading-relaxed">{myReview.comment}</p>
                    {myReview.doctorReply ? (
                      <p className="mt-3 rounded-md bg-surface-muted p-3 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">Reply from {appointment.doctorName}: </span>
                        {myReview.doctorReply}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <form onSubmit={onSubmitReview} noValidate className="flex max-w-xl flex-col gap-4">
                    <p className="text-sm text-muted-foreground">
                      You can leave one review for this completed consultation. It appears on the
                      practitioner&apos;s public profile.
                    </p>
                    <Field label="Rating" htmlFor="review-rating" required>
                      <Select
                        id="review-rating"
                        value={rating}
                        onChange={(event) => setRating(event.target.value)}
                      >
                        <option value="5">5 — Excellent</option>
                        <option value="4">4 — Very good</option>
                        <option value="3">3 — Good</option>
                        <option value="2">2 — Fair</option>
                        <option value="1">1 — Poor</option>
                      </Select>
                    </Field>
                    <Field
                      label="Comment"
                      htmlFor="review-comment"
                      required
                      error={reviewError ?? undefined}
                      hint="At least 10 characters."
                    >
                      <Textarea
                        id="review-comment"
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                        aria-invalid={Boolean(reviewError)}
                        placeholder="Tell other patients how the consultation went."
                      />
                    </Field>
                    <div>
                      <Button type="submit" disabled={isReviewing}>
                        <ClipboardList className="size-4" aria-hidden="true" />
                        {isReviewing ? "Submitting…" : "Submit review"}
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          ) : null}

          <ConfirmDialog
            open={cancelOpen}
            title="Cancel this appointment?"
            description="The slot will be released so another patient can book it. This cannot be undone."
            confirmLabel="Cancel appointment"
            cancelLabel="Keep appointment"
            tone="danger"
            isConfirming={isCancelling}
            confirmDisabled={cancelReason.trim().length < 3}
            onConfirm={() => void onCancel()}
            onClose={() => {
              if (!isCancelling) setCancelOpen(false);
            }}
          >
            <Field
              label="Reason for cancelling"
              htmlFor="cancel-reason"
              required
              error={cancelError ?? undefined}
            >
              <Textarea
                id="cancel-reason"
                value={cancelReason}
                onChange={(event) => {
                  setCancelReason(event.target.value);
                  setCancelError(null);
                }}
                aria-invalid={Boolean(cancelError)}
                placeholder="Let the practitioner know why you need to cancel."
              />
            </Field>
          </ConfirmDialog>
        </div>
      ) : null}
    </DashboardShell>
  );
}
