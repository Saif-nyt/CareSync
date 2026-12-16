import type { Department } from "./types";

/**
 * The six departments required by the assignment brief.
 * Placeholder content — will be served by `GET /api/departments`.
 */
export const departments: Department[] = [
  {
    slug: "cardiology",
    name: "Cardiology",
    tagline: "Heart & vascular care",
    description:
      "Assessment and management of chest pain, arrhythmia, hypertension and heart failure, with ECG and echocardiography on referral.",
    icon: "HeartPulse",
    conditions: ["Chest pain", "High blood pressure", "Palpitations", "Heart failure"],
    specialistCount: 42,
  },
  {
    slug: "neurology",
    name: "Neurology",
    tagline: "Brain & nervous system",
    description:
      "Care for headaches, seizures, stroke recovery, tremor and nerve pain, including long-term management plans.",
    icon: "Brain",
    conditions: ["Migraine", "Epilepsy", "Stroke recovery", "Neuropathy"],
    specialistCount: 28,
  },
  {
    slug: "pediatrics",
    name: "Pediatrics",
    tagline: "Infants, children & teens",
    description:
      "Growth monitoring, immunisation schedules, fever and infection care for children from birth to 18 years.",
    icon: "Baby",
    conditions: ["Fever", "Vaccination", "Growth concerns", "Childhood asthma"],
    specialistCount: 51,
  },
  {
    slug: "dermatology",
    name: "Dermatology",
    tagline: "Skin, hair & nails",
    description:
      "Diagnosis and treatment of acne, eczema, psoriasis, hair loss and pigmentation disorders.",
    icon: "Sparkles",
    conditions: ["Acne", "Eczema", "Psoriasis", "Hair loss"],
    specialistCount: 34,
  },
  {
    slug: "orthopedics",
    name: "Orthopedics",
    tagline: "Bones, joints & mobility",
    description:
      "Management of fractures, sports injuries, joint pain and post-operative rehabilitation.",
    icon: "Bone",
    conditions: ["Back pain", "Joint stiffness", "Sports injury", "Fracture follow-up"],
    specialistCount: 37,
  },
  {
    slug: "general-medicine",
    name: "General Medicine",
    tagline: "Everyday adult health",
    description:
      "First-line assessment for fever, fatigue, diabetes, thyroid disorders and routine health screening.",
    icon: "Stethoscope",
    conditions: ["Fever", "Diabetes", "Thyroid", "Fatigue"],
    specialistCount: 96,
  },
];

export function getDepartmentBySlug(slug: string): Department | undefined {
  return departments.find((department) => department.slug === slug);
}
