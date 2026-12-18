import { CalendarCheck, FileLock2, ShieldCheck, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Container, Section, SectionHeading } from "@/components/ui/container";

interface Commitment {
  icon: LucideIcon;
  title: string;
  detail: string;
}

/**
 * Commitments the platform actually enforces on the server.
 *
 * There are no invented statistics or testimonials here: every claim below
 * describes a rule the API applies to listings, availability, fees or records.
 */
const commitments: Commitment[] = [
  {
    icon: ShieldCheck,
    title: "Credentials reviewed before listing",
    detail:
      "Practitioner profiles stay hidden from search and cannot receive bookings until an administrator approves their licence and qualifications.",
  },
  {
    icon: CalendarCheck,
    title: "Availability is real",
    detail:
      "Every slot is published by the treating practitioner. A booked slot is held for exactly one patient, and a cancelled appointment frees it again.",
  },
  {
    icon: Wallet,
    title: "No hidden charges",
    detail:
      "Consultation fees are set on the practitioner profile and shown before you pay. Payments run through Stripe's hosted checkout and count as paid only after Stripe's signed webhook verifies them.",
  },
  {
    icon: FileLock2,
    title: "Clinical records stay private",
    detail:
      "Consultation notes and prescriptions are visible only to you and the practitioner who treated you. Clinic accounts manage scheduling, not clinical content.",
  },
];

export function TrustSection() {
  return (
    <Section id="trust" className="border-y border-border bg-surface-muted">
      <Container>
        <SectionHeading
          eyebrow="Trust &amp; safety"
          title="Built on verification, not promises"
          description="These are the rules CareSync enforces in software — not marketing claims or placeholder statistics."
          align="center"
        />

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {commitments.map(({ icon: Icon, title, detail }) => (
            <li key={title} className="rounded-lg border border-border bg-surface p-5 shadow-card">
              <span className="grid size-10 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{detail}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
