import { CalendarCheck, Search, Stethoscope, Wallet } from "lucide-react";

import { Container, Section, SectionHeading } from "@/components/ui/container";

const steps = [
  {
    icon: Search,
    title: "Find your specialist",
    description:
      "Filter by department, city or consultation fee. Every listed practitioner has had credentials and licensing reviewed.",
  },
  {
    icon: CalendarCheck,
    title: "Pick an available slot",
    description:
      "See genuine availability by date and time, and choose an online video consultation or an in-person visit.",
  },
  {
    icon: Wallet,
    title: "Confirm your booking",
    description:
      "Pay the consultation fee through Stripe's secure hosted checkout. Your request reaches the practitioner directly and the slot is held for you.",
  },
  {
    icon: Stethoscope,
    title: "Get your consultation",
    description:
      "Join by video or attend in person. Consultation notes, prescriptions and follow-up instructions land in your records.",
  },
];

/** The four-step workflow required by the assignment brief. */
export function HowItWorks() {
  return (
    <Section id="how-it-works">
      <Container>
        <SectionHeading
          eyebrow="How CareSync works"
          title="From search to consultation in four steps"
          description="No call-backs, no waiting on hold. Everything you need to make a decision is on the specialist's profile before you book."
          align="center"
        />

        <ol className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <li key={title} className="relative">
              {index < steps.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute left-[3.25rem] top-6 hidden h-px w-[calc(100%-2.5rem)] bg-gradient-to-r from-primary-200 to-transparent lg:block dark:from-primary-800"
                />
              ) : null}

              <div className="relative flex h-full flex-col rounded-lg border border-border bg-surface p-5 shadow-card">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-md bg-primary-600 text-white shadow-sm">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Step {index + 1}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-semibold tracking-tight">{title}</h3>

                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
