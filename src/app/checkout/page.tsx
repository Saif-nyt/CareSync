import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutClient, CheckoutSkeleton } from "@/components/checkout/checkout-client";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review your appointment and pay the consultation fee securely through Stripe.",
  robots: { index: false, follow: false },
};

interface CheckoutPageProps {
  searchParams: Promise<{ appointmentId?: string | string[] }>;
}

async function CheckoutLoader({ searchParams }: CheckoutPageProps) {
  const resolved = await searchParams;
  const raw = resolved.appointmentId;
  const appointmentId = (Array.isArray(raw) ? raw[0] : raw)?.trim() || null;
  return <CheckoutClient appointmentId={appointmentId} />;
}

export default function CheckoutPage({ searchParams }: CheckoutPageProps) {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <CheckoutLoader searchParams={searchParams} />
    </Suspense>
  );
}
