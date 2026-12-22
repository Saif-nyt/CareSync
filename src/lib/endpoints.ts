/**
 * Typed endpoint functions. Components call these, never `fetch`.
 */

import {
  apiDownload,
  apiRequest,
  toQuery,
  type AccountProfile,
  type AdminUser,
  type Appointment,
  type AppointmentPaymentsResponse,
  type AssistantChatResult,
  type AssistantConversation,
  type AssistantConversationDetail,
  type AuditLog,
  type CheckoutSession,
  type ClinicalRecord,
  type ClinicAffiliation,
  type ClinicDetail,
  type ClinicSummary,
  type ContactTicket,
  type Department,
  type DoctorDetail,
  type DoctorPatientHistory,
  type DoctorSummary,
  type OperatorAnalytics,
  type Paginated,
  type PatientMedicalProfile,
  type Payment,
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

export const searchDoctors = (
  params: DoctorSearchParams,
  options: { signal?: AbortSignal } = {},
) =>
  apiRequest<Paginated<DoctorSummary>>(`/api/doctors/search${toQuery(params as never)}`, {
    signal: options.signal,
  });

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

/* ------------------------------------------------------------------ clinics */

export const listClinics = (params: { q?: string; city?: string; limit?: number } = {}) =>
  apiRequest<{ items: ClinicSummary[] }>(`/api/clinics${toQuery(params)}`);

export const getClinic = (id: string) =>
  apiRequest<ClinicDetail>(`/api/clinics/${encodeURIComponent(id)}`);

export const getMyClinic = () => apiRequest<ClinicSummary | null>("/api/clinics/me/profile");

export const saveMyClinic = (body: {
  name: string;
  description: string;
  address: string;
  city: string;
  area?: string | null;
  phone: string;
  email?: string | null;
  hours?: string | null;
  facilities: string[];
}) => apiRequest<ClinicSummary>("/api/clinics/me/profile", { method: "PUT", body });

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

/** Explicit, idempotent practitioner check-in for the treating doctor only. */
export const markAppointmentAttendance = (id: string) =>
  apiRequest<Appointment>(`/api/appointments/${encodeURIComponent(id)}/attendance`, {
    method: "POST",
  });

/* ------------------------------------------------------------------ payments */

/** Starts (or resumes) a Stripe-hosted Checkout Session for an appointment. */
export const createPaymentCheckout = (appointmentId: string) =>
  apiRequest<CheckoutSession>("/api/payments/checkout", {
    method: "POST",
    body: { appointmentId },
  });

export const listMyPayments = (
  params: { status?: string; page?: number; limit?: number } = {},
) => apiRequest<Paginated<Payment>>(`/api/payments/me${toQuery(params as never)}`);

export const getAppointmentPayments = (appointmentId: string) =>
  apiRequest<AppointmentPaymentsResponse>(
    `/api/payments/appointment/${encodeURIComponent(appointmentId)}`,
  );

export const getPayment = (id: string) =>
  apiRequest<Payment>(`/api/payments/${encodeURIComponent(id)}`);

export const listAllPayments = (
  params: {
    status?: string;
    q?: string;
    appointmentId?: string;
    patientId?: string;
    page?: number;
    limit?: number;
  } = {},
) => apiRequest<Paginated<Payment>>(`/api/payments/admin${toQuery(params as never)}`);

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

/** Treating-doctor-only patient medical history, checked server-side against appointments. */
export const getPatientMedicalHistory = (patientId: string) =>
  apiRequest<DoctorPatientHistory>(
    `/api/records/doctor/patient/${encodeURIComponent(patientId)}/history`,
  );

export interface NewAttachmentInput {
  label?: string;
  fileName: string;
  mimeType: "application/pdf" | "image/png" | "image/jpeg" | "image/webp";
  dataBase64: string;
}

export const createConsultationNote = (body: {
  appointmentId: string;
  diagnosis: string;
  notes: string;
  followUp?: string;
  attachments?: NewAttachmentInput[];
}) => apiRequest<ClinicalRecord>("/api/records/consultation-note", { method: "POST", body });

/** Authenticated download of a clinical attachment (owner patient, author doctor, admin). */
export const downloadRecordAttachment = (attachmentId: string) =>
  apiDownload(`/api/records/attachments/${encodeURIComponent(attachmentId)}`);

/** Downloadable PDF consultation invoice generated by the API from the verified payment record. */
export const downloadPaymentInvoice = (paymentId: string) =>
  apiDownload(`/api/payments/${encodeURIComponent(paymentId)}/invoice`);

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

export const getMyProfile = () => apiRequest<AccountProfile>("/api/profile/me");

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

/** Verified, active clinics the signed-in doctor is authorised to assign to slots. */
export const listClinicAffiliations = () =>
  apiRequest<{ items: ClinicAffiliation[] }>("/api/slots/me/affiliations");

export const listSlots = (params: {
  doctorId?: string;
  from?: string;
  to?: string;
  availableOnly?: boolean;
  limit?: number;
} = {}) => apiRequest<{ items: Slot[] }>(`/api/slots${toQuery(params as never)}`);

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

/**
 * Admin-only visibility toggle for the public verification badge. Never changes
 * the practitioner's verification status — unverified doctors are rejected.
 */
export const setDoctorBadgeVisibility = (id: string, visible: boolean) =>
  apiRequest<DoctorDetail>(`/api/admin/doctors/${id}/badge`, {
    method: "PATCH",
    body: { visible },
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

/* ------------------------------------------------------------------ clinics */

export const listClinicsForAdmin = (status?: string) =>
  apiRequest<{ items: ClinicSummary[] }>(`/api/admin/clinics${toQuery({ status })}`);

export const verifyClinic = (
  id: string,
  decision: "VERIFIED" | "REJECTED",
  notes?: string,
) =>
  apiRequest<ClinicSummary>(`/api/admin/clinics/${id}/verify`, {
    method: "POST",
    body: { decision, notes },
  });

export const listContactTickets = () =>
  apiRequest<{ items: ContactTicket[] }>("/api/contact");

export const resolveContactTicket = (id: string) =>
  apiRequest<ContactTicket>(`/api/contact/${id}`, { method: "PATCH" });

/* --------------------------------------------------------------- departments */

export const createDepartment = (body: Record<string, unknown>) =>
  apiRequest<Department>("/api/departments", { method: "POST", body });

export const updateDepartment = (id: string, body: Record<string, unknown>) =>
  apiRequest<Department>(`/api/departments/${id}`, { method: "PATCH", body });

export const deleteDepartment = (id: string) =>
  apiRequest<{ id: string }>(`/api/departments/${id}`, { method: "DELETE" });

/* ------------------------------------------------------------------ account */

export interface AccountIdentity {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    providerType: string | null;
    verificationStatus: string | null;
    status: string;
  };
  credential: string;
}

export const getAccountIdentity = () => apiRequest<AccountIdentity>("/api/account/me");

/* -------------------------------------------------------------- operator req */

export const requestOperatorAccess = (providerType: "DOCTOR" | "CLINIC") =>
  apiRequest<{ providerType: string; role: string; verificationStatus: string }>(
    "/api/account/operator-request",
    { method: "POST", body: { providerType } },
  );

/* ------------------------------------------------------------ AI assistant */

export const listAssistantConversations = () =>
  apiRequest<{ items: AssistantConversation[] }>("/api/assistant/conversations");

export const getAssistantConversation = (id: string) =>
  apiRequest<AssistantConversationDetail>(
    `/api/assistant/conversations/${encodeURIComponent(id)}`,
  );

export const sendAssistantMessage = (body: { conversationId?: string; message: string }) =>
  apiRequest<AssistantChatResult>("/api/assistant/chat", { method: "POST", body });

export const deleteAssistantConversation = (id: string) =>
  apiRequest<{ id: string }>(`/api/assistant/conversations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });