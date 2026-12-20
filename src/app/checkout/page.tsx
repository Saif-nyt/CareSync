import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutClient } from "@/components/checkout/checkout-client";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review your appointment and pay the consultation fee securely through Stripe.",
  robots: { index: false, follow: false },
};

type CheckoutSearchParams = Promise<{ appointmentId?: string | string[] }>;

interface CheckoutPageProps {
  searchParams: CheckoutSearchParams;
}

function CheckoutPageFallback() {
  return (
    <Container className="py-12">
      <div
        className="mx-auto flex max-w-5xl flex-col gap-6"
        aria-busy="true"
        aria-label="Loading checkout"
      >
        <Skeleton className="h-4 w-52" />
        <Skeleton className="h-10 w-80 max-w-full" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Skeleton className="h-72 w-full rounded-lg" />
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      </div>
    </Container>
  );
}

async function CheckoutLoader({ searchParams }: CheckoutPageProps) {
  const resolved = await searchParams;
  const raw = resolved.appointmentId;
  const appointmentId = (Array.isArray(raw) ? raw[0] : raw)?.trim() || null;
  return <CheckoutClient appointmentId={appointmentId} />;
}

export default function CheckoutPage({ searchParams }: CheckoutPageProps) {
  return (
    <Suspense fallback={<CheckoutPageFallback />}>
      <CheckoutLoader searchParams={searchParams} />
    </Suspense>
  );
}
