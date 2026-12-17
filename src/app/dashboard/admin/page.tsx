import { AdminOverview } from "@/components/admin/admin-overview";

export const metadata = {
  title: "Admin dashboard",
  description: "Platform overview, verification queue, users and support tickets.",
};

export default function AdminDashboardPage() {
  return <AdminOverview />;
}
