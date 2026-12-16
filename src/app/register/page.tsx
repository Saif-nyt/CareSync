import { CalendarCheck, FileText, ShieldCheck } from "lucide-react";
import { Suspense } from "react";

import { RegisterForm } from "@/components/auth/register-form";
import { Logo } from "@/components/common/logo";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "Create an account",
  description:
    "Create a CareSync patient account, or register as a doctor or clinic to list your availability.",
};

const benefits = [
  { icon: CalendarCheck, text: "Hold a slot with a verified specialist in a few steps." },
  { icon: FileText, text: "Consultation notes, prescriptions and history kept together." },
  { icon: ShieldCheck, text: "Clinics see your scheduling, never your private clinical records." },
];

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-px w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto grid max-w-5xl items-start gap-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <Logo />
          <h1 className="mt-8 text-3xl font-semibold leading-tight tracking-tight">
            Create your CareSync account
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
            Patients register in under a minute. Doctors and clinics register with the same form and are
            reviewed before their listing becomes bookable.
          </p>

          <ul className="mt-8 flex flex-col gap-3.5">
            {benefits.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-muted-foreground">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="pt-1.5 leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="w-full rounded-xl border border-border bg-surface p-6 shadow-card sm:p-8">
          <div className="lg:hidden">
            <Logo />
          </div>

          <h2 className="mt-6 text-2xl font-semibold tracking-tight lg:mt-0">Create account</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Choose the account type that matches how you use CareSync.
          </p>

          <div className="mt-6">
            <Suspense fallback={<FormSkeleton />}>
              <RegisterForm />
            </Suspense>
          </div>
        </div>
      </div>
    </Container>
  );
}
