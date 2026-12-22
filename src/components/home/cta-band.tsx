"use client";

import { ArrowRight, CalendarDays, LayoutDashboard, PhoneCall, UserPlus } from "lucide-react";
import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { contactDetails } from "@/data/site";
import { ROLE_HOME } from "@/lib/roles";
import { useAuth, type SessionUser } from "@/lib/session";

const PENDING_DESCRIPTION =
  "Find verified specialists, compare consultation fees and hold a real slot for an online or in-person visit.";

/** Signed-in guidance tailored to the workspace the account actually opens. */
function sessionDescription(user: SessionUser): string {
  if (user.role === "ADMIN") {
    return "You're signed in. Verification, users, departments and platform health are all in your admin dashboard.";
  }

  if (user.role === "OPERATOR") {
    return user.providerType === "CLINIC"
      ? "You're signed in. Your clinic profile and verification status are in your dashboard."
      : "You're signed in. Your schedule, patient queue and practice profile are all in your dashboard.";
  }

  return "You're signed in. Your appointments, prescriptions and consultation notes are already in one place — find a specialist whenever you need your next visit.";
}

/**
 * Closing call to action, with an offline fallback for patients who prefer to
 * call. The copy and actions adapt to the session so signed-in users are never
 * invited to create another account.
 */
export function CtaBand() {
  const { user, isPending } = useAuth();
  const isAuthenticated = Boolean(user);
  const role = user?.role ?? "USER";
  const isStaff = isAuthenticated && role !== "USER";

  const heading = isStaff
    ? "Your CareSync workspace is ready."
    : "Find the right specialist and hold a slot with them today.";

  const description = isPending
    ? PENDING_DESCRIPTION
    : user
      ? sessionDescription(user)
      : "Create a free patient account to keep your appointments, prescriptions and consultation notes in one place. Practitioners and clinics can register to list their availability.";

  return (
    <section className="py-16 sm:py-20">
      <Container>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-700 via-primary-800 to-primary-950 px-6 py-12 sm:px-12 sm:py-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary-400/20 blur-3xl"
          />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{heading}</h2>
              <p className="mt-3 text-base leading-relaxed text-primary-100">{description}</p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row" aria-busy={isPending}>
                {isStaff ? (
                  <>
                    <Link
                      href={ROLE_HOME[role].dashboardHref}
                      className={buttonClasses({
                        size: "lg",
                        className: "bg-white text-primary-800 hover:bg-primary-50",
                      })}
                    >
                      <LayoutDashboard className="size-4" aria-hidden="true" />
                      Go to dashboard
                    </Link>
                    <Link
                      href="/specialists"
                      className={buttonClasses({
                        variant: "outline",
                        size: "lg",
                        className:
                          "border-primary-300/60 bg-transparent text-white hover:bg-primary-700/60 hover:text-white",
                      })}
                    >
                      Find a specialist
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/specialists"
                      className={buttonClasses({
                        size: "lg",
                        className: "bg-white text-primary-800 hover:bg-primary-50",
                      })}
                    >
                      Find a specialist
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>

                    {isPending ? (
                      <span
                        aria-hidden="true"
                        className="h-12 w-full animate-pulse rounded-lg bg-white/10 motion-reduce:animate-none sm:w-44"
                      />
                    ) : isAuthenticated ? (
                      <Link
                        href="/dashboard/patient/appointments"
                        className={buttonClasses({
                          variant: "outline",
                          size: "lg",
                          className:
                            "border-primary-300/60 bg-transparent text-white hover:bg-primary-700/60 hover:text-white",
                        })}
                      >
                        <CalendarDays className="size-4" aria-hidden="true" />
                        My appointments
                      </Link>
                    ) : (
                      <Link
                        href="/register"
                        className={buttonClasses({
                          variant: "outline",
                          size: "lg",
                          className:
                            "border-primary-300/60 bg-transparent text-white hover:bg-primary-700/60 hover:text-white",
                        })}
                      >
                        <UserPlus className="size-4" aria-hidden="true" />
                        Create an account
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <p className="flex items-center gap-2 text-sm font-semibold text-white">
                <PhoneCall className="size-4" aria-hidden="true" />
                Prefer to book by phone?
              </p>
              <a
                href={`tel:${contactDetails.appointmentHelpline.replace(/\s+/g, "")}`}
                className="mt-2 inline-flex min-h-11 items-center text-xl font-semibold tracking-tight text-white underline-offset-4 hover:underline xl:min-h-0"
              >
                {contactDetails.appointmentHelpline}
              </a>
              <p className="mt-1 text-xs text-primary-100">{contactDetails.appointmentHelplineHours}</p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
