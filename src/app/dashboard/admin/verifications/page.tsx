import { AdminVerifications } from "@/components/admin/admin-verifications";

export const metadata = {
  title: "Practitioner verification",
  description: "Review practitioner credentials and approve or reject applications.",
};

export default function AdminVerificationsPage() {
  return <AdminVerifications />;
}
