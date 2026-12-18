import { Suspense } from "react";

import { PaymentReceipt } from "@/components/patient/payment-receipt";
import { LoadingPanel } from "@/components/dashboard/panel-states";
import { Container } from "@/components/ui/container";

export const metadata = {
  title: "Payment receipt",
  description: "Printable receipt for a CareSync consultation payment.",
};

async function ReceiptLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PaymentReceipt paymentId={id} />;
}

export default function PaymentReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <Container className="py-10 sm:py-14">
          <div className="mx-auto max-w-3xl">
            <LoadingPanel rows={3} />
          </div>
        </Container>
      }
    >
      <ReceiptLoader params={params} />
    </Suspense>
  );
}
