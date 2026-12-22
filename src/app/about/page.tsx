import {
  ArrowRight,
  Bot,
  BrainCircuit,
  Building2,
  CalendarCheck2,
  ClipboardList,
  Compass,
  HeartHandshake,
  HeartPulse,
  History,
  Info,
  LockKeyhole,
  ReceiptText,
  Scale,
  ShieldCheck,
  Siren,
  Stethoscope,
  Target,
} from "lucide-react";
import Link from "next/link";

import { MedicalCentresDirectory } from "@/components/about/medical-centres-directory";
import { HowItWorks } from "@/components/home/how-it-works";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Container, Section, SectionHeading } from "@/components/ui/container";

export const metadata = {
  title: "About us",
  description:
    "CareSync's vision, mission, clinical advisory framework, medical centre network and the core clinical standards behind the platform.",
};

const heroPillars = [
  {
    icon: ShieldCheck,
    title: "Verified practitioner profiles",
    body: "Credentials and identity are reviewed before a specialist can be represented as verified.",
  },
  {
    icon: CalendarCheck2,
    title: "Real availability, clear fees",
    body: "Patients see published consultation fees and live slots before they book.",
  },
  {
    icon: LockKeyhole,
    title: "Role-based access to records",
    body: "Clinical records stay limited to the patient and authorised practitioners involved in their care.",
  },
];

const governanceAreas = [
  {
    icon: Stethoscope,
    title: "Medical Specialists & Clinical Review",
    body: "Clinical review of specialist scope of practice, clinical content and escalation pathways across departments.",
  },
  {
    icon: HeartPulse,
    title: "Patient Safety & Clinical Quality",
    body: "Oversight of patient-safety guardrails, incident review and quality indicators across digital care journeys.",
  },
  {
    icon: HeartHandshake,
    title: "Nursing & Care Coordination",
    body: "Guidance on patient navigation, care handoffs and follow-up support between appointments.",
  },
  {
    icon: Scale,
    title: "Medical Ethics & Patient Privacy",
    body: "Review of consent, privacy expectations and the responsible use of patient information.",
  },
  {
    icon: BrainCircuit,
    title: "Digital Health & AI Safety",
    body: "Clinical oversight of AI assistant boundaries, limitation disclosures and safe escalation to human care.",
  },
];

const clinicalStandards = [
  {
    icon: ShieldCheck,
    title: "Practitioner Verification",
    body: "Healthcare professional profiles are subject to credential and identity verification before being represented as verified specialists.",
  },
  {
    icon: LockKeyhole,
    title: "Patient Privacy & Data Protection",
    body: "Patient medical information is accessible only through authorised, role-based access. Sensitive records are not exposed to unrelated users or providers.",
  },
  {
    icon: CalendarCheck2,
    title: "Secure Appointment Management",
    body: "Appointment bookings, status transitions, cancellations and attendance records follow controlled backend workflows.",
  },
  {
    icon: ClipboardList,
    title: "Clinical Documentation",
    body: "Consultation records, patient symptoms and prescriptions are managed through authorised clinical workflows.",
  },
  {
    icon: ReceiptText,
    title: "Transparent Healthcare Pricing",
    body: "Consultation fees and payment status are displayed clearly, with secure payment processing and transaction records.",
  },
  {
    icon: Bot,
    title: "Responsible AI Assistance",
    body: "The AI Health Assistant offers preliminary educational guidance and department suggestions. It does not diagnose disease, replace a physician or provide emergency treatment.",
  },
  {
    icon: Siren,
    title: "Patient Safety",
    body: "The platform clearly communicates when users should seek professional medical assessment or emergency assistance.",
  },
  {
    icon: History,
    title: "Clinical Accountability",
    body: "Appropriate access controls and audit records are maintained for sensitive clinical operations.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-border bg-surface-muted">
        <Container className="py-12 sm:py-16 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-primary-700 dark:text-primary-300">
                About CareSync
              </p>
              <h1 className="text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl lg:text-[2.9rem]">
                Healthcare access should not depend on who you know
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                CareSync exists to make finding a trustworthy specialist straightforward — with verified
                credentials, honest availability and pricing you can see before you commit.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link href="/specialists" className={buttonClasses({ size: "lg" })}>
                  Find a specialist
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="#standards"
                  className={buttonClasses({ variant: "outline", size: "lg" })}
                >
                  Read our clinical standards
                </Link>
              </div>
            </div>

            <aside
              aria-label="What guides the CareSync platform"
              className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                What guides the platform
              </p>
              <ul className="mt-3 flex flex-col divide-y divide-border">
                {heroPillars.map(({ icon: Icon, title, body }) => (
                  <li key={title} className="flex gap-3.5 py-4 first:pt-3 last:pb-0">
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </Container>
      </section>

      <Section>
        <Container>
          <SectionHeading
            eyebrow="Platform vision & mission"
            title="Our Vision & Mission"
            description="The direction behind CareSync, and the commitments that shape how the platform is built."
          />

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <article className="flex h-full flex-col rounded-lg border border-border bg-surface p-6 shadow-card sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2.5 text-sm font-semibold uppercase tracking-[0.12em] text-primary-700 dark:text-primary-300">
                  <span className="grid size-10 place-items-center rounded-md bg-primary-50 dark:bg-primary-950">
                    <Compass className="size-5" aria-hidden="true" />
                  </span>
                  Our Vision
                </h3>
                <span className="font-mono text-xs font-semibold text-muted-foreground">01</span>
              </div>
              <p className="mt-5 text-lg font-medium leading-relaxed tracking-tight sm:text-xl">
                To make quality healthcare more accessible through trusted specialists, connected medical
                services and responsible digital healthcare technology.
              </p>
              <p className="mt-5 border-t border-border pt-4 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Accessible · Connected · Responsible
              </p>
            </article>

            <article className="flex h-full flex-col rounded-lg border border-border bg-surface p-6 shadow-card sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2.5 text-sm font-semibold uppercase tracking-[0.12em] text-accent-700 dark:text-accent-300">
                  <span className="grid size-10 place-items-center rounded-md bg-accent-50 dark:bg-accent-900">
                    <Target className="size-5" aria-hidden="true" />
                  </span>
                  Our Mission
                </h3>
                <span className="font-mono text-xs font-semibold text-muted-foreground">02</span>
              </div>
              <p className="mt-5 text-lg font-medium leading-relaxed tracking-tight sm:text-xl">
                To simplify the healthcare journey by connecting patients with verified medical
                professionals, providing transparent appointment booking and enabling secure, organized
                healthcare experiences.
              </p>
              <p className="mt-5 border-t border-border pt-4 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Verified specialists · Transparent booking · Secure records
              </p>
            </article>
          </div>
        </Container>
      </Section>

      <Section id="clinical-governance" className="border-y border-border bg-surface-muted">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
            <div>
              <SectionHeading
                eyebrow="Healthcare advisory team"
                title="Clinical Advisory & Governance"
                description="CareSync is built around patient safety, responsible healthcare technology and professional clinical oversight. Our governance framework is designed to support reliable digital healthcare experiences."
              />

              <div className="mt-6 rounded-lg border border-primary-200 bg-primary-50/70 p-4 dark:border-primary-900 dark:bg-primary-950/50">
                <p className="flex items-start gap-2.5 text-sm leading-relaxed text-primary-900 dark:text-primary-100">
                  <Info
                    className="mt-0.5 size-4 shrink-0 text-primary-700 dark:text-primary-300"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold">
                      Advisory appointments and professional profiles will be published following formal
                      confirmation.
                    </strong>{" "}
                    No adviser is named or presented as appointed until their role is confirmed and they
                    consent to publication.
                  </span>
                </p>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                The areas below describe the disciplines the governance framework is being structured
                around. Appointment to any advisory role is pending, and no clinical endorsement is
                implied.
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <h3 className="text-sm font-semibold tracking-tight">Governance focus areas</h3>
                <Badge tone="warning">Advisory appointments pending</Badge>
              </div>
              <ul className="divide-y divide-border">
                {governanceAreas.map(({ icon: Icon, title, body }, index) => (
                  <li key={title} className="flex gap-4 p-5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <h4 className="text-base font-semibold tracking-tight">{title}</h4>
                        <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                          Planned role · 0{index + 1}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </Section>

      <Section id="medical-centres">
        <Container>
          <SectionHeading
            eyebrow="Care network"
            title="Medical Centres &amp; Healthcare Network"
            description="Explore medical centres and healthcare providers listed on CareSync. Our directory helps patients discover available healthcare services and specialists."
            action={
              <Link href="/clinics" className={buttonClasses({ variant: "outline", size: "sm" })}>
                View all centres
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            }
          />

          <div className="mt-8">
            <MedicalCentresDirectory />
          </div>
        </Container>
      </Section>

      <Section id="standards" className="border-y border-border bg-surface-muted">
        <Container>
          <SectionHeading
            eyebrow="Core clinical standards"
            title="The standards behind every CareSync interaction"
            description="These are the operating principles the platform is designed around — from verification and privacy to pricing, AI boundaries and clinical accountability."
          />

          <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {clinicalStandards.map(({ icon: Icon, title, body }, index) => (
              <li
                key={title}
                className="rounded-lg border border-border bg-surface p-5 shadow-card"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>

          <p className="mt-6 flex items-start gap-2.5 rounded-lg border border-border bg-surface px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary-600 dark:text-primary-400" aria-hidden="true" />
            <span>
              CareSync does not claim certification, accreditation or regulatory approval from WHO, ISO, a
              government medical authority or any other external body. These standards describe how the
              platform is designed and operated.
            </span>
          </p>
        </Container>
      </Section>

      <HowItWorks />

      <Section spacing="tight">
        <Container>
          <div className="overflow-hidden rounded-xl bg-primary-950 px-6 py-10 text-white sm:px-10 sm:py-12 dark:border dark:border-primary-800">
            <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-300">
                  Get started with CareSync
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                  Find a Specialist
                </h2>
                <p className="mt-3 text-base leading-relaxed text-primary-100">
                  Compare practitioners by department, consultation fee and consultation mode — then book
                  a real slot for an online or in-person visit.
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                <Link
                  href="/specialists"
                  className={buttonClasses({
                    size: "lg",
                    className:
                      "bg-white text-primary-900 hover:bg-primary-50 focus-visible:outline-white",
                  })}
                >
                  Find a specialist
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/clinics"
                  className={buttonClasses({
                    variant: "outline",
                    size: "lg",
                    className:
                      "border-primary-300/60 bg-transparent text-white hover:bg-primary-900 hover:text-white focus-visible:outline-white",
                  })}
                >
                  <Building2 className="size-4" aria-hidden="true" />
                  Browse medical centres
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
