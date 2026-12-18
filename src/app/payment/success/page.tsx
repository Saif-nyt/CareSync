import type { Metadata } from "next";
import { Suspense } from "react";

import { PaymentPageFallback } from "@/components/payments/payment-page-fallback";
import { PaymentSuccess } from "@/components/payments/payment-success";

export const metadata: Metadata = {
  title: "Payment confirmation",
  description: "Confirm the verified payment status of your CareSync appointment.",
  robots: { index: false, follow: false },
};

interface PaymentSuccessPageProps {
  searchParams: Promise<{
    session_id?: string | string[];
    appointmentId?: string | string[];
  }>;
}

function first(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() || null;
}

async function PaymentSuccessLoader({ searchParams }: PaymentSuccessPageProps) {
  const resolved = await searchParams;
  return (
    <PaymentSuccess
      sessionId={first(resolved.session_id)}
      appointmentId={first(resolved.appointmentId)}
    />
  );
}

export default function PaymentSuccessPage({ searchParams }: PaymentSuccessPageProps) {
  return (
    <Suspense fallback={<PaymentPageFallback />}>
      <PaymentSuccessLoader searchParams={searchParams} />
    </Suspense>
  );
}
