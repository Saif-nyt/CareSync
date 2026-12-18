import { PatientPayments } from "@/components/patient/patient-payments";

export const metadata = {
  title: "Payment history",
  description: "Stripe payment attempts, verified statuses and receipts for your appointments.",
};

export default function PatientPaymentsPage() {
  return <PatientPayments />;
}
