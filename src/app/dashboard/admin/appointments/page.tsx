import { AdminAppointments } from "@/components/admin/admin-appointments";

export const metadata = {
  title: "Appointment oversight",
  description: "Review all appointments and apply administrative status changes.",
};

export default function AdminAppointmentsPage() {
  return <AdminAppointments />;
}
