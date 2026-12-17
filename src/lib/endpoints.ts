/**
 * Typed endpoint functions. Components call these, never `fetch`.
 */

import {
  apiRequest,
  toQuery,
  type AdminUser,
  type Appointment,
  type AuditLog,
  type ClinicalRecord,
  type ContactTicket,
  type Department,
  type DoctorDetail,
  type DoctorSummary,
  type OperatorAnalytics,
  type Paginated,
  type PatientMedicalProfile,
  type PlatformAnalytics,
  type Prescription,
  type Review,
  type Slot,
  type SymptomLog,
} from "./api";

/* ------------------------------------------------------------------ public */

export const getDepartments = () => apiRequest<{ items: Department[] }>("/api/departments");

export interface DoctorSearchParams {
  q?: string;
  department?: string;
  location?: string;
  minFee?: number;
  maxFee?: number;
  mode?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export const searchDoctors = (params: DoctorSearchParams) =>
  apiRequest<Paginated<DoctorSummary>>(`/api/doctors/search${toQuery(params as never)}`);

export const getDoctor = (id: string) => apiRequest<DoctorSummary>(`/api/doctors/${id}`);

export const getDoctorSlots = (doctorId: string) =>
  apiRequest<{ items: Slot[] }>(`/api/slots/doctor/${doctorId}`);

export const getDoctorReviews = (doctorId: string) =>
  apiRequest<{ items: Review[] }>(`/api/reviews/doctor/${doctorId}`);

export const submitContact = (body: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) => apiRequest<{ id: string; ticket: string }>("/api/contact", { method: "POST", body });

/* -------------------------------------------------------------- appointments */

export const bookAppointment = (body: {
  slotId: string;
  mode?: string;
  reason?: string;
}) => apiRequest<Appointment>("/api/appointments", { method: "POST", body });

export const listAppointments = (params: {
  status?: string;
  scope?: "upcoming" | "past" | "all";
  page?: number;
  limit?: number;
}) => apiRequest<Paginated<Appointment>>(`/api/appointments${toQuery(params as never)}`);

export const getAppointment = (id: string) => apiRequest<Appointment>(`/api/appointments/${id}`);

export const cancelAppointment = (id: string, reason: string) =>
  apiRequest<Appointment>(`/api/appointments/${id}/cancel`, {
    method: "POST",
    body: { reason },
  });

export const updateAppointmentStatus = (id: string, status: string, reason?: string) =>
  apiRequest<Appointment>(`/api/appointments/${id}/status`, {
    method: "PATCH",
    body: { status, reason },
  });

/* ------------------------------------------------------------------ records */

export const getMyMedicalProfile = () =>
  apiRequest<PatientMedicalProfile | null>("/api/records/me/profile");

export const saveMyMedicalProfile = (body: Partial<PatientMedicalProfile>) =>
  apiRequest<PatientMedicalProfile>("/api/records/me/profile", { method: "PUT", body });

export const listMySymptoms = () =>
  apiRequest<{ items: SymptomLog[] }>("/api/records/me/symptoms");

export const addSymptom = (body: {
  symptoms: string;
  severity: "MILD" | "MODERATE" | "SEVERE";
  notes?: string;
}) => apiRequest<SymptomLog>("/api/records/me/symptoms", { method: "POST", body });

export const getMyRecords = () =>
  apiRequest<{ records: ClinicalRecord[]; prescriptions: Prescription[] }>("/api/records/me");

export const getAppointmentRecords = (appointmentId: string) =>
  apiRequest<{ records: ClinicalRecord[]; prescriptions: Prescription[] }>(
    `/api/records/appointment/${appointmentId}`,
  );

export const createConsultationNote = (body: {
  appointmentId: string;
  diagnosis: string;
  notes: string;
  followUp?: string;
}) => apiRequest<ClinicalRecord>("/api/records/consultation-note", { method: "POST", body });

export const createPrescription = (body: {
  appointmentId: string;
  items: Array<{ medicine: string; dosage: string; duration: string; instructions?: string }>;
  advice?: string;
}) => apiRequest<Prescription>("/api/records/prescriptions", { method: "POST", body });

/* ------------------------------------------------------------------ reviews */

export const createReview = (body: { appointmentId: string; rating: number; comment: string }) =>
  apiRequest<Review>("/api/reviews", { method: "POST", body });

export const listMyReviews = () => apiRequest<{ items: Review[] }>("/api/reviews/me");

/* ------------------------------------------------------------------ profile */

export const updateProfile = (body: {
  name?: string;
  phone?: string | null;
  bio?: string | null;
  imageUrl?: string | null;
}) => apiRequest<{ id: string }>("/api/profile", { method: "PATCH", body });

export const uploadAvatar = (image: string) =>
  apiRequest<{ url: string }>("/api/profile/avatar", { method: "POST", body: { image } });

export const listSavedSpecialists = () =>
  apiRequest<{ items: DoctorSummary[] }>("/api/profile/saved");

export const saveSpecialist = (doctorId: string) =>
  apiRequest<{ saved: boolean }>(`/api/profile/saved/${doctorId}`, { method: "POST" });

export const unsaveSpecialist = (doctorId: string) =>
  apiRequest<{ saved: boolean }>(`/api/profile/saved/${doctorId}`, { method: "DELETE" });

/* ------------------------------------------------------------- practitioner */

export const getMyDoctorProfile = () => apiRequest<DoctorDetail | null>("/api/doctors/me/profile");

export const saveMyDoctorProfile = (body: Record<string, unknown>) =>
  apiRequest<DoctorDetail>("/api/doctors/me/profile", { method: "PUT", body });

export const addCredential = (body: { label: string; url: string }) =>
  apiRequest<DoctorDetail>("/api/doctors/me/credentials", { method: "POST", body });

export const createSlot = (body: {
  date: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: string;
  clinicId?: string | null;
}) => apiRequest<Slot>("/api/slots", { method: "POST", body });

export const updateSlot = (id: string, body: Record<string, unknown>) =>
  apiRequest<Slot>(`/api/slots/${id}`, { method: "PATCH", body });

export const deleteSlot = (id: string) =>
  apiRequest<{ id: string }>(`/api/slots/${id}`, { method: "DELETE" });

export const getOperatorAnalytics = () =>
  apiRequest<OperatorAnalytics>("/api/analytics/operator");

/* -------------------------------------------------------------------- admin */

export const getPlatformAnalytics = () =>
  apiRequest<PlatformAnalytics>("/api/analytics/platform");

export const listPendingDoctors = () =>
  apiRequest<{ items: DoctorDetail[] }>("/api/admin/doctors/pending");

export const listAllDoctorsForAdmin = (status?: string) =>
  apiRequest<{ items: DoctorDetail[] }>(`/api/admin/doctors${toQuery({ status })}`);

export const verifyDoctor = (id: string, decision: "VERIFIED" | "REJECTED", notes?: string) =>
  apiRequest<DoctorDetail>(`/api/admin/doctors/${id}/verify`, {
    method: "POST",
    body: { decision, notes },
  });

export const listUsers = (params: { q?: string; role?: string }) =>
  apiRequest<{ items: AdminUser[] }>(`/api/admin/users${toQuery(params)}`);

export const changeUserRole = (id: string, role: string) =>
  apiRequest<{ id: string; role: string }>(`/api/admin/users/${id}/role`, {
    method: "PATCH",
    body: { role },
  });

export const suspendUser = (id: string, reason: string) =>
  apiRequest<{ id: string }>(`/api/admin/users/${id}/suspend`, {
    method: "POST",
    body: { reason },
  });

export const reactivateUser = (id: string) =>
  apiRequest<{ id: string }>(`/api/admin/users/${id}/reactivate`, { method: "POST" });

export const listAuditLogs = () =>
  apiRequest<{ items: AuditLog[] }>("/api/admin/audit-logs");

export const listContactTickets = () =>
  apiRequest<{ items: ContactTicket[] }>("/api/contact");

/* --------------------------------------------------------------- departments */

export const createDepartment = (body: Record<string, unknown>) =>
  apiRequest<Department>("/api/departments", { method: "POST", body });

export const deleteDepartment = (id: string) =>
  apiRequest<{ id: string }>(`/api/departments/${id}`, { method: "DELETE" });

/* -------------------------------------------------------------- operator req */

export const requestOperatorAccess = (providerType: "DOCTOR" | "CLINIC") =>
  apiRequest<{ providerType: string; role: string; verificationStatus: string }>(
    "/api/account/operator-request",
    { method: "POST", body: { providerType } },
  );