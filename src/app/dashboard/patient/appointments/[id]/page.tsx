import { Suspense } from "react";

import { PatientAppointmentDetail } from "@/components/patient/patient-appointment-detail";
import { LoadingPanel } from "@/components/dashboard/panel-states";

export const metadata = {
  title: "Appointment details",
};

function AppointmentSuspenseBoundary({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10"><LoadingPanel rows={4} /></div>}>
      <AppointmentDetailLoader params={params} />
    </Suspense>
  );
}

async function AppointmentDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PatientAppointmentDetail appointmentId={id} />;
}

export default function PatientAppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <AppointmentSuspenseBoundary params={params} />;
}
