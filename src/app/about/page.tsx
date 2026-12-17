import { HeartHandshake, ShieldCheck, Target } from "lucide-react";
import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";
import { Container, Section, SectionHeading } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = {
  title: "About us",
  description:
    "CareSync's mission, vision and the clinical standards every listed practitioner is held to.",
};

const standards = [
  {
    title: "Credentials verified before listing",
    body: "Every practitioner submits their medical degree, registration number and specialty certification. Listings stay hidden until a reviewer approves them.",
  },
  {
    title: "Licence status kept current",
    body: "Verification is rechecked periodically. A lapsed or suspended registration removes the practitioner's ability to receive bookings.",
  },
  {
    title: "Transparent fees and modes",
    body: "Consultation fees and consultation mode are published on every profile before a booking is made. There are no undisclosed charges.",
  },
  {
    title: "Records you control",
    body: "Consultation notes, prescriptions and appointment history are visible only to you and the practitioner who treated you. Clinics see scheduling, not clinical content.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About CareSync"
        title="Healthcare access should not depend on who you know"
        description="CareSync exists to make finding a trustworthy specialist straightforward — with verified credentials, honest availability and pricing you can see before you commit."
      />

      <Section>
        <Container>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface p-6 shadow-card">
              <span className="grid size-11 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                <Target className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-xl font-semibold tracking-tight">Our mission</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Remove the guesswork from seeing a specialist. A patient should be able to find the right
                department, compare practitioners on qualification and fee, and hold a confirmed slot — without
                phone calls, referrals or uncertainty about whether the appointment is real.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-surface p-6 shadow-card">
              <span className="grid size-11 place-items-center rounded-md bg-accent-50 text-accent-700 dark:bg-accent-900 dark:text-accent-300">
                <HeartHandshake className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-xl font-semibold tracking-tight">Our vision</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                A national network where every clinic, diagnostic centre and independent practitioner can
                publish genuine availability, and every patient — in Dhaka or in Cumilla — has the same
                access to specialist care.
              </p>
            </div>
          </div>
        </Container>
      </Section>

      <Section id="standards" className="border-y border-border bg-surface-muted">
        <Container>
          <SectionHeading
            eyebrow="Clinical standards"
            title="What we hold every listed practitioner to"
            description="These are the rules the platform enforces, not marketing claims. Where a rule is enforced by software, it is enforced on the server."
          />

          <ul className="mt-10 grid gap-5 sm:grid-cols-2">
            {standards.map((standard) => (
              <li key={standard.title} className="rounded-lg border border-border bg-surface p-5 shadow-card">
                <h3 className="flex items-start gap-2.5 text-base font-semibold tracking-tight">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
                  {standard.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{standard.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section spacing="tight">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-border bg-surface p-6 shadow-card sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Questions about a listing?</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Our support team can confirm a practitioner&apos;s verification status and credentials on file.
              </p>
            </div>
            <Link href="/contact" className={buttonClasses({ size: "lg" })}>
              Contact support
            </Link>
          </div>
        </Container>
      </Section>
    </>
  );
}
