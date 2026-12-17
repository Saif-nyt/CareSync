import { AdminClinics } from "@/components/admin/admin-clinics";

export const metadata = {
  title: "Clinic verification",
  description: "Review clinic profiles and approve or reject applications for the public directory.",
};

export default function AdminClinicsPage() {
  return <AdminClinics />;
}
