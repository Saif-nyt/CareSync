import { PatientOverview } from "@/components/patient/patient-overview";

export const metadata = {
  title: "Patient dashboard",
  description: "Your upcoming appointments, medical record and saved specialists.",
};

export default function PatientDashboardPage() {
  return <PatientOverview />;
}
