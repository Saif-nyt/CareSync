import { ShieldCheck, Stethoscope, Users } from "lucide-react";
import Link from "next/link";

import { AuthForm } from "@/components/auth/auth-form";
import { Logo } from "@/components/common/logo";
import { Container } from "@/components/ui/container";

export const metadata = {
  title: "Sign in",
  description: "Sign in to your CareSync patient, doctor or clinic account.",
};

const assurances = [
  { icon: ShieldCheck, text: "Your session is validated by the CareSync API on every request." },
  { icon: Users, text: "Patients see only their own appointments, records and prescriptions." },
  { icon: Stethoscope, text: "Practitioner accounts are verified before they can receive bookings." },
];

export default function LoginPage() {
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto grid max-w-5xl items-start gap-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <Logo />
          <h1 className="mt-8 text-3xl font-semibold leading-tight tracking-tight">
            Welcome back to CareSync
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
            Sign in to manage bookings, review prescriptions and keep your appointments in one place.
          </p>

          <ul className="mt-8 flex flex-col gap-3.5">
            {assurances.map(({ icon: Icon, text }) => (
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

          <h2 className="mt-6 text-2xl font-semibold tracking-tight lg:mt-0">Sign in</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Enter your details, or continue with Google.
          </p>

          <div className="mt-6">
            <AuthForm mode="sign-in" />
          </div>

          <p className="mt-6 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
            Practitioner or clinic?{" "}
            <Link href="/register?type=doctor" className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline sm:min-h-0">
              Register your practice
            </Link>
            . Accounts are reviewed before listings go live.
          </p>
        </div>
      </div>
    </Container>
  );
}
