import { AdminPayments } from "@/components/admin/admin-payments";

export const metadata = {
  title: "Transactions",
  description: "Audit Stripe payment records across CareSync.",
};

export default function AdminPaymentsPage() {
  return <AdminPayments />;
}
