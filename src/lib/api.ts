/**
 * Centralized CareSync API client.
 *
 * One place owns the base URL, credentials, error normalisation and the
 * response envelope, so no component talks to `fetch` directly.
 */

import { AUTH_BASE_URL } from "./auth-client";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? AUTH_BASE_URL;

/** Envelope returned by every CareSync endpoint. */
interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }

  /** 401 — the caller has no valid credential. */
  get isUnauthenticated(): boolean {
    return this.status === 401;
  }

  /** 403 — authenticated but not allowed (including suspended accounts). */
  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isConflict(): boolean {
    return this.status === 409;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Bearer token; when omitted the httpOnly session cookie is used. */
  token?: string;
  signal?: AbortSignal;
  /** Next.js cache hint. Mutations and per-user reads must stay uncached. */
  cache?: RequestCache;
}

function errorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (typeof record.message === "string" && record.message.length > 0) return record.message;
  }
  return fallback;
}

/** Performs a request and unwraps `{ success, message, data }`. */
export async function apiRequest<TData>(
  path: string,
  options: RequestOptions = {},
): Promise<TData> {
  const { method = "GET", body, token, signal, cache = "no-store" } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include",
      cache,
      signal,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiError(
      "Could not reach the CareSync API. Check that the server is running.",
      0,
      cause,
    );
  }

  if (response.status === 204) return undefined as TData;

  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      errorMessage(payload, `Request failed with status ${response.status}.`),
      response.status,
      payload,
    );
  }

  const envelope = payload as ApiEnvelope<TData> | null;

  // Better Auth endpoints answer with their own shape, not the envelope.
  if (envelope && typeof envelope === "object" && "success" in envelope) {
    return envelope.data;
  }

  return payload as TData;
}

/**
 * Authenticated binary download (PDF invoices, clinical attachments). Uses the
 * same credentials and error normalisation as `apiRequest`.
 */
export async function apiDownload(
  path: string,
): Promise<{ blob: Blob; filename: string | null }> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
  } catch (cause) {
    throw new ApiError(
      "Could not reach the CareSync API. Check that the server is running.",
      0,
      cause,
    );
  }

  if (!response.ok) {
    let payload: unknown = null;
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
    throw new ApiError(
      errorMessage(payload, `Download failed with status ${response.status}.`),
      response.status,
      payload,
    );
  }

  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  return { blob: await response.blob(), filename: match?.[1] ?? null };
}

/* -------------------------------------------------------------------------- */
/* Domain types — mirrors the API payloads                                    */
/* -------------------------------------------------------------------------- */

export type ConsultationMode = "ONLINE" | "IN_PERSON";
export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export interface Department {
  _id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  icon: string;
  conditions: string[];
}

export interface DoctorSummary {
  _id: string;
  userId: string;
  name: string;
  headline: string;
  departmentId: string;
  departmentSlug: string;
  specialty: string;
  qualifications: string[];
  experienceYears: number;
  consultationFee: number;
  bio: string;
  city: string;
  area: string;
  modes: ConsultationMode[];
  languages: string[];
  imageUrl?: string | null;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  /** Curated demonstration profile; clearly labelled and never a real clinician. */
  isDemoProfile?: boolean;
  /** Admin-controlled visibility of the public "Verified" badge (false unless genuinely verified). */
  verifiedBadgeVisible?: boolean;
  ratingAvg: number;
  ratingCount: number;
}

export interface DoctorDetail extends DoctorSummary {
  registrationNumber?: string;
  credentials?: Array<{ label: string; url: string }>;
  clinicName?: string | null;
  verificationNotes?: string | null;
  /** Admin view: whether the public verification badge is currently shown. */
  badgeVisible?: boolean;
}

export type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface ClinicSummary {
  _id: string;
  userId: string;
  name: string;
  description: string;
  address: string;
  city: string;
  area?: string | null;
  phone: string;
  email?: string | null;
  hours?: string | null;
  facilities: string[];
  imageUrl?: string | null;
  verificationStatus: VerificationStatus;
  verificationNotes?: string | null;
  accountStatus?: "ACTIVE" | "SUSPENDED";
  createdAt?: string;
  updatedAt?: string;
}

export interface ClinicDetail extends ClinicSummary {
  doctors: DoctorSummary[];
}

export interface Slot {
  _id: string;
  doctorId: string;
  doctorName: string;
  clinicId?: string | null;
  startAt: string;
  endAt: string;
  fee: number;
  mode: ConsultationMode;
  status: "AVAILABLE" | "BOOKED" | "CANCELLED";
}

export type AppointmentPaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface Appointment {
  _id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorDepartmentSlug: string;
  slotId: string;
  scheduledAt: string;
  endAt: string;
  mode: ConsultationMode;
  fee: number;
  status: AppointmentStatus;
  reason?: string | null;
  cancelledBy?: "PATIENT" | "OPERATOR" | "ADMIN" | null;
  cancellationReason?: string | null;
  bookingRef?: string;
  paymentStatus: AppointmentPaymentStatus;
  amountPaid?: number | null;
  paymentId?: string | null;
  paymentReference?: string | null;
  paidAt?: string | null;
  attendanceMarkedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "EXPIRED" | "REFUNDED";

export interface Payment {
  _id: string;
  appointmentId: string;
  bookingRef: string;
  patientId: string;
  patientName: string;
  patientEmail?: string | null;
  doctorId: string;
  doctorName: string;
  doctorDepartmentSlug?: string | null;
  appointmentScheduledAt: string;
  appointmentEndAt: string;
  appointmentMode: ConsultationMode;
  amount: number;
  currency: string;
  chargeAmountMinor: number;
  chargeCurrency: string;
  fxRate: number;
  provider: "stripe";
  status: PaymentStatus;
  stripeSessionId?: string | null;
  stripePaymentIntentId?: string | null;
  sessionExpiresAt?: string | null;
  paidAt?: string | null;
  failedAt?: string | null;
  cancelledAt?: string | null;
  expiredAt?: string | null;
  refundedAt?: string | null;
  refundedAmountMinor?: number | null;
  stripeRefundId?: string | null;
  failureReason?: string | null;
  refundRequired?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutSession {
  paymentId: string;
  sessionId: string;
  url: string;
  status: PaymentStatus;
  reused: boolean;
  amount: number;
  currency: string;
  chargeAmountMinor: number;
  chargeCurrency: string;
  sessionExpiresAt: string | null;
}

export interface ChargePreview {
  amountMinor: number;
  currency: string;
  fxRate: number;
  feeAmount: number;
  feeCurrency: string;
}

export interface AppointmentPaymentsResponse {
  chargePreview: ChargePreview | null;
  appointment: {
    _id: string;
    patientId: string;
    doctorId: string;
    doctorName: string;
    doctorDepartmentSlug: string;
    bookingRef: string;
    scheduledAt: string;
    endAt: string;
    mode: ConsultationMode;
    fee: number;
    status: AppointmentStatus;
    paymentStatus: AppointmentPaymentStatus;
    amountPaid: number | null;
    paymentId: string | null;
    paymentReference: string | null;
    paidAt: string | null;
    cancellationReason?: string | null;
    cancelledBy?: "PATIENT" | "OPERATOR" | "ADMIN" | null;
  };
  items: Payment[];
  latest: Payment | null;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface OperatorAnalytics {
  totals: {
    appointments: number;
    completed: number;
    upcoming: number;
    revenue: number;
    currency: string;
    ratingAvg: number;
    ratingCount: number;
  };
  months: Array<{ month: string; appointments: number; completed: number; revenue: number }>;
  paymentAnalyticsAvailable: true;
}

export interface PlatformAnalytics {
  users: number;
  patients: number;
  operators: number;
  verifiedDoctors: number;
  pendingDoctors: number;
  clinics: number;
  appointments: number;
  activeAppointments: number;
  completedAppointments: number;
  revenue: number;
  ratingAvg: number;
  ratingCount: number;
  contactMessages: number;
  topSpecialties: Array<{ department: string; count: number }>;
  monthly: Array<{ month: string; appointments: number }>;
  paymentAnalyticsAvailable: true;
}

export interface ClinicalRecord {
  _id: string;
  appointmentId: string;
  patientId: string;
  doctorName: string;
  diagnosis: string;
  notes: string;
  followUp?: string | null;
  attachments?: RecordAttachment[];
  createdAt: string;
}

export interface Prescription {
  _id: string;
  appointmentId: string;
  patientId: string;
  doctorName: string;
  items: Array<{ medicine: string; dosage: string; duration: string; instructions?: string }>;
  advice?: string | null;
  createdAt: string;
}

export interface PatientMedicalProfile {
  _id?: string;
  userId?: string;
  bloodGroup?: string | null;
  allergies: string[];
  conditions: string[];
  medications: string[];
  emergencyContact?: string | null;
}

export interface SymptomLog {
  _id: string;
  symptoms: string;
  severity: "MILD" | "MODERATE" | "SEVERE";
  notes?: string | null;
  recordedAt: string;
}

/** Doctor-scoped, privacy-limited medical profile and symptom history. */
export interface DoctorPatientHistory {
  profile: {
    bloodGroup?: string | null;
    allergies: string[];
    conditions: string[];
    medications: string[];
    updatedAt: string;
  } | null;
  symptoms: SymptomLog[];
}

export interface Review {
  _id: string;
  appointmentId: string;
  doctorId: string;
  patientName: string;
  rating: number;
  comment: string;
  doctorReply?: string | null;
  createdAt: string;
}

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: "USER" | "OPERATOR" | "ADMIN";
  providerType?: string | null;
  verificationStatus?: string | null;
  status?: "ACTIVE" | "SUSPENDED" | null;
  createdAt: string;
}

export interface AuditLog {
  _id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string | null;
  createdAt: string;
}

export interface AccountProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  bio: string | null;
  image: string | null;
  role: string;
  providerType: string | null;
  verificationStatus: string | null;
}

export interface ContactTicket {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "OPEN" | "RESOLVED";
  createdAt: string;
}

/* ---------------------------------------------------------- AI assistant */

export interface AssistantConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

export interface RecommendedSlot {
  id: string;
  startAt: string;
  endAt: string;
  mode: ConsultationMode;
  fee: number;
}

export interface RecommendedSpecialist {
  id: string;
  name: string;
  specialty: string;
  departmentSlug: string;
  consultationFee: number;
  ratingAvg: number;
  ratingCount: number;
  isDemoProfile: boolean;
  verifiedBadgeVisible: boolean;
  nextSlots: RecommendedSlot[];
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  kind: "standard" | "emergency";
  emergency: boolean;
  /** Genuine bookable specialists relevant to a standard assistant reply. */
  recommendations?: RecommendedSpecialist[];
  createdAt: string;
}

export interface TrustMetrics {
  completedConsultations: number;
  verifiedSpecialists: number;
  departments: number;
  averageRating: number;
  ratingCount: number;
}

export interface PublicTestimonial {
  id: string;
  patientDisplayName: string;
  rating: number;
  comment: string;
  doctorName: string;
  doctorSpecialty: string;
  doctorId: string;
  createdAt: string;
}

export interface PublicTrustOverview {
  metrics: TrustMetrics;
  testimonials: PublicTestimonial[];
}

export interface RecordAttachment {
  id: string;
  label: string;
  fileName: string;
  mimeType: string;
  size: number;
}

export interface ClinicAffiliation {
  _id: string;
  name: string;
  city: string;
  area?: string | null;
}

export interface AssistantChatResult {
  conversation: AssistantConversation;
  /** The user message and assistant reply created by this turn. */
  messages: [AssistantMessage, AssistantMessage];
  emergency: boolean;
}

export interface AssistantConversationDetail {
  conversation: AssistantConversation;
  messages: AssistantMessage[];
}

/** Builds a query string from defined, non-empty values only. */
export function toQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || value === false) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}