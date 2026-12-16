import { BadgeCheck, CalendarCheck, ShieldCheck, Video } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { StarRating } from "@/components/common/star-rating";
import { HeroSearch } from "@/components/home/hero-search";
import { formatFee } from "@/lib/format";

const highlights = [
  { icon: ShieldCheck, label: "Credentials checked before listing" },
  { icon: Video, label: "Online and in-person consultations" },
  { icon: CalendarCheck, label: "Real availability, no phone calls" },
];

/**
 * Homepage hero.
 *
 * The visual is composed from the product's own primitives (a slot card and a
 * practitioner card) rather than stock photography, so it demonstrates the real
 * interface and stays crisp at every breakpoint.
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
            <Badge tone="primary" className="mb-5">
              <BadgeCheck className="size-3.5" aria-hidden="true" />
              288 credential-verified specialists
            </Badge>

            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              See the right specialist <span className="text-primary-700 dark:text-primary-400">today</span>,
              not next month.
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Search verified cardiologists, neurologists, paediatricians and more across Bangladesh. Check
              real availability, compare consultation fees, and confirm a slot for an online or in-person
              visit in minutes.
            </p>

            <HeroSearch />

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
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Next available
                </p>
                <Badge tone="success">Confirmed</Badge>
              </div>

              <div className="mt-4 flex items-start gap-4">
                <Avatar name="Ayesha Rahman" size="lg" />
                <div className="min-w-0">
                  <p className="text-base font-semibold tracking-tight">Dr. Ayesha Rahman</p>
                  <p className="text-sm text-muted-foreground">Interventional Cardiologist</p>
                  <div className="mt-2">
                    <StarRating value={4.9} count={412} />
                  </div>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 rounded-lg bg-surface-muted p-4 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Appointment</dt>
                  <dd className="mt-0.5 font-medium">Today, 6:30 PM</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Mode</dt>
                  <dd className="mt-0.5 font-medium">Online video</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Duration</dt>
                  <dd className="mt-0.5 font-medium">30 minutes</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Fee</dt>
                  <dd className="mt-0.5 font-medium">{formatFee(1800)}</dd>
                </div>
              </dl>

              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                Online payment is not enabled yet. Appointments are confirmed by the practitioner and settled
                at the visit or through the clinic.
              </p>
            </div>

            <div className="absolute -bottom-6 -left-4 hidden w-56 rounded-xl border border-border bg-surface p-4 shadow-card-hover sm:block">
              <p className="text-xs text-muted-foreground">Verification</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                <ShieldCheck className="size-4 text-success-600" aria-hidden="true" />
                Licence &amp; certificates on file
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
