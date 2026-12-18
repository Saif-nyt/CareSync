import type { Metadata } from "next";
import { Suspense } from "react";

import { PaymentFail } from "@/components/payments/payment-fail";
import { PaymentPageFallback } from "@/components/payments/payment-page-fallback";

export const metadata: Metadata = {
  title: "Payment not completed",
  description: "Your CareSync appointment payment attempt did not complete.",
  robots: { index: false, follow: false },
};

interface PaymentFailPageProps {
  searchParams: Promise<{
    appointmentId?: string | string[];
    paymentId?: string | string[];
  }>;
}

function first(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() || null;
}

async function PaymentFailLoader({ searchParams }: PaymentFailPageProps) {
  const resolved = await searchParams;
  return (
    <PaymentFail
      appointmentId={first(resolved.appointmentId)}
      paymentId={first(resolved.paymentId)}
    />
  );
}

export default function PaymentFailPage({ searchParams }: PaymentFailPageProps) {
  return (
    <Suspense fallback={<PaymentPageFallback />}>
      <PaymentFailLoader searchParams={searchParams} />
    </Suspense>
  );
}
