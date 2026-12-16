/**
 * Shared shapes for the placeholder dataset.
 *
 * Everything under `src/data` is plain, serialisable mock data. It is kept out
 * of components so each collection can be replaced by a `fetch` against the
 * CareSync API without touching a single view.
 */

export interface Department {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  /** Lucide icon name, resolved by the UI layer. */
  icon: string;
  /** Conditions commonly handled, used for search matching. */
  conditions: string[];
  specialistCount: number;
}

export type ConsultationMode = "ONLINE" | "IN_PERSON";

export interface Specialist {
  id: string;
  slug: string;
  name: string;
  headline: string;
  departmentSlug: string;
  specialty: string;
  qualifications: string[];
  experienceYears: number;
  feeBdt: number;
  rating: number;
  reviewCount: number;
  area: string;
  city: string;
  practice: string;
  modes: ConsultationMode[];
  languages: string[];
  verified: boolean;
  availableToday: boolean;
  nextAvailable: string;
  bio: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  authorName: string;
  authorContext: string;
  rating: number;
}

export interface TrustMetric {
  label: string;
  value: string;
  hint: string;
  icon: string;
}
