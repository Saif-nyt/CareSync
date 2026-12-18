import {
  CalendarDays,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  ShieldCheck,
  Video,
  type LucideIcon,
} from "lucide-react";

import { AppointmentPaymentBadge } from "@/components/payments/payment-status-badge";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import type { AppointmentPaymentsResponse, ChargePreview } from "@/lib/api";
import { formatDate, formatFee, formatTime } from "@/lib/format";
import { formatDepartment } from "@/lib/payment-status";
import { cn } from "@/lib/utils";

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon
        className="mt-0.5 size-4 shrink-0 text-primary-600 dark:text-primary-400"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm font-medium text-foreground">{value}</dd>
      </div>
    </div>
  );
}

const assurances = [
  { icon: ShieldCheck, text: "Payments processed securely by Stripe" },
  { icon: CreditCard, text: "Card details never stored by CareSync" },
  { icon: Mail, text: "Payment confirmed only after Stripe's verified webhook" },
];

function formatPreviewCharge(preview: ChargePreview): string {
  const currency = preview.currency.toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
      preview.amountMinor / 100,
    );
  } catch {
    return `${(preview.amountMinor / 100).toFixed(2)} ${currency}`;
  }
}

/** Order summary built from the real appointment record. */
export function OrderSummary({
  appointment,
  chargePreview,
  className,
}: {
  appointment: AppointmentPaymentsResponse["appointment"];
  chargePreview?: ChargePreview | null;
  className?: string;
}) {
  const time = `${formatTime(appointment.scheduledAt)}${
    appointment.endAt ? ` – ${formatTime(appointment.endAt)}` : ""
  }`;
  const showConversion =
    chargePreview &&
    (chargePreview.currency.toLowerCase() !== "bdt" || chargePreview.fxRate !== 1);

  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-muted px-5 py-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Order summary
        </h2>
        <AppointmentPaymentBadge status={appointment.paymentStatus} />
      </div>

      <div className="flex flex-col gap-5 p-5">
        <div className="flex items-start gap-3">
          <Avatar name={appointment.doctorName} size="md" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{appointment.doctorName}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {formatDepartment(appointment.doctorDepartmentSlug)}
            </p>
          </div>
        </div>

        <dl className="flex flex-col gap-3">
          <DetailRow icon={CalendarDays} label="Date" value={formatDate(appointment.scheduledAt)} />
          <DetailRow icon={Clock} label="Time" value={time} />
          <DetailRow
            icon={appointment.mode === "ONLINE" ? Video : MapPin}
            label="Mode"
            value={
              appointment.mode === "ONLINE"
                ? "Online video consultation"
                : "In-person visit"
            }
          />
        </dl>

        <dl className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Booking reference</dt>
            <dd className="font-mono text-xs font-medium">{appointment.bookingRef}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Consultation fee</dt>
            <dd className="font-medium tabular-nums">{formatFee(appointment.fee)}</dd>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-border pt-3">
            <dt className="text-base font-semibold text-foreground">Total due today</dt>
            <dd className="text-xl font-semibold tracking-tight tabular-nums">
              {formatFee(appointment.fee)}
            </dd>
          </div>
          {showConversion && chargePreview ? (
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Charged through Stripe as {formatPreviewCharge(chargePreview)} (1{" "}
              {chargePreview.currency.toUpperCase()} = {chargePreview.fxRate} BDT).
            </p>
          ) : null}
        </dl>

        <ul className="flex flex-col gap-2.5 rounded-lg bg-surface-muted p-4 text-xs text-muted-foreground">
          {assurances.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-2">
              <Icon
                className="mt-0.5 size-3.5 shrink-0 text-primary-600 dark:text-primary-400"
                aria-hidden="true"
              />
              <span className="leading-relaxed">{text}</span>
            </li>
          ))}
        </ul>

        <p className="text-xs leading-relaxed text-muted-foreground">
          If your plans change, you can cancel the appointment from your patient dashboard while
          it is still upcoming.
        </p>
      </div>
    </Card>
  );
}
