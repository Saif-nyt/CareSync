import { OperatorOverview } from "@/components/operator/operator-overview";

export const metadata = {
  title: "Operator dashboard",
  description: "Practitioner schedule, patient queue and verification status.",
};

export default function OperatorDashboardPage() {
  return <OperatorOverview />;
}
