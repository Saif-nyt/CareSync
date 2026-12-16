import type { Testimonial, TrustMetric } from "./types";

/**
 * Placeholder social proof.
 *
 * `BR-41` requires that trust metrics are either computed from live data or
 * clearly labelled as illustrative. Until booking data exists these are
 * labelled in the UI, never presented as measured platform statistics.
 */
export const trustMetricsAreIllustrative = true;

export const trustMetrics: TrustMetric[] = [
  {
    label: "Consultations completed",
    value: "10,480",
    hint: "Online and in-person across all departments",
    icon: "Video",
  },
  {
    label: "Patient satisfaction",
    value: "98.4%",
    hint: "Average rating across 6,200+ reviews",
    icon: "Star",
  },
  {
    label: "Verified specialists",
    value: "288",
    hint: "Credential-checked before listing",
    icon: "ShieldCheck",
  },
  {
    label: "Median booking time",
    value: "2 min",
    hint: "From search to confirmed slot",
    icon: "Clock",
  },
];

export const testimonials: Testimonial[] = [
  {
    id: "t1",
    quote:
      "My father had been short of breath for weeks. I filtered for a cardiologist available the same evening, booked a slot in Gulshan, and we were seen within two hours of searching.",
    authorName: "Rehnuma Karim",
    authorContext: "Booked a cardiology consultation for a parent",
    rating: 5,
  },
  {
    id: "t2",
    quote:
      "The online follow-up meant I did not have to miss a full day of work for a fifteen-minute review. The prescription arrived in my records before I got home.",
    authorName: "Sabbir Ahmed",
    authorContext: "Ongoing diabetes follow-up",
    rating: 5,
  },
  {
    id: "t3",
    quote:
      "Every specialist I looked at showed their qualifications and whether they had been verified. That was the part that made me comfortable booking for my daughter.",
    authorName: "Nazmun Nahar",
    authorContext: "Paediatric consultation",
    rating: 5,
  },
  {
    id: "t4",
    quote:
      "I could see the fee, the mode and the exact time before confirming. No phone calls, no guessing whether the doctor would actually be there.",
    authorName: "Imtiaz Hossain",
    authorContext: "Orthopaedic consultation",
    rating: 4,
  },
  {
    id: "t5",
    quote:
      "Living in Sylhet, travelling to Dhaka for a follow-up was exhausting. Booking an online slot for my mother's neurology review changed that completely.",
    authorName: "Farhana Yasmin",
    authorContext: "Neurology follow-up from outside Dhaka",
    rating: 5,
  },
];
