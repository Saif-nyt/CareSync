import type { Metadata } from "next";
import { Suspense } from "react";

import { PaymentCancel } from "@/components/payments/payment-cancel";
import { PaymentPageFallback } from "@/components/payments/payment-page-fallback";

export const metadata: Metadata = {
  title: "Payment cancelled",
  description: "Your CareSync Stripe Checkout was cancelled before payment completed.",
  robots: { index: false, follow: false },
};

interface PaymentCancelPageProps {
  searchParams: Promise<{ appointmentId?: string | string[] }>;
}

function first(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() || null;
}

async function PaymentCancelLoader({ searchParams }: PaymentCancelPageProps) {
  const resolved = await searchParams;
  return <PaymentCancel appointmentId={first(resolved.appointmentId)} />;
}

export default function PaymentCancelPage({ searchParams }: PaymentCancelPageProps) {
  return (
    <Suspense fallback={<PaymentPageFallback />}>
      <PaymentCancelLoader searchParams={searchParams} />
    </Suspense>
  );
}
