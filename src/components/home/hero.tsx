import { CalendarDays, MousePointerClick, Search, ShieldCheck, Stethoscope } from "lucide-react";
import { Suspense } from "react";

import { HeroSearch } from "@/components/home/hero-search";
import { Container } from "@/components/ui/container";
import { serverGet } from "@/lib/server-api";

const highlights = [
  { icon: ShieldCheck, label: "Credentials checked before listing" },
  { icon: Stethoscope, label: "Online and in-person consultations" },
  { icon: CalendarDays, label: "Real availability, no phone calls" },
];

const steps = [
  { icon: Search, title: "Find a verified specialist", detail: "Filter by department, city or fee." },
  { icon: CalendarDays, title: "Pick a live slot", detail: "Availability comes straight from their schedule." },
  { icon: MousePointerClick, title: "Pay & confirm the slot", detail: "Secure card payment through Stripe Checkout." },
];

/**
 * Homepage hero.
 *
 * The visual is composed from the product's own primitives rather than stock
 * photography, and describes only behaviours the platform actually enforces.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border bg-surface-muted">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-40 size-[36rem] rounded-full bg-primary-100/60 blur-3xl dark:bg-primary-950/40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-40 size-[32rem] rounded-full bg-accent-100/50 blur-3xl dark:bg-accent-900/30"
      />

      <Container className="relative py-16 lg:py-24">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="animate-fade-up">
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              See the right specialist <span className="text-primary-700 dark:text-primary-400">today</span>,
              not next month.
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Search verified cardiologists, neurologists, paediatricians and more across Bangladesh. Check
              real availability, compare consultation fees, and confirm a slot for an online or in-person
              visit in minutes.
            </p>

            <Suspense
              fallback={
                <div className="mt-7 h-[4.5rem] w-full max-w-3xl animate-pulse rounded-xl bg-surface-sunken" />
              }
            >
              <HeroSearchLoader />
            </Suspense>

            <ul className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-6">
              {highlights.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Icon className="size-4 shrink-0 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md animate-fade-in lg:max-w-none">
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-card-hover">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                How booking works
              </p>

              <ol className="mt-4 flex flex-col gap-3">
                {steps.map(({ icon: Icon, title, detail }, index) => (
                  <li key={title} className="flex items-start gap-3 rounded-lg bg-surface-muted p-3.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">
                        <span className="mr-1.5 text-muted-foreground">{index + 1}.</span>
                        {title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{detail}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                Consultation fees are paid online through Stripe&apos;s hosted checkout. Every
                appointment is still reviewed and confirmed by the practitioner.
              </p>
            </div>

            <div className="absolute -bottom-6 -left-4 hidden w-56 rounded-xl border border-border bg-surface p-4 shadow-card-hover sm:block">
              <p className="text-xs text-muted-foreground">Verification</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                <ShieldCheck className="size-4 text-success-600" aria-hidden="true" />
                Licence &amp; certificates reviewed
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

async function HeroSearchLoader() {
  const data = await serverGet<{ items: Array<{ slug: string; name: string }> }>("/api/departments");
  return <HeroSearch departments={data?.items ?? []} />;
}
