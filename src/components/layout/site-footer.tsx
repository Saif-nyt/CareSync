import { Mail, MapPin, Phone } from "lucide-react";
import { cacheLife } from "next/cache";
import Link from "next/link";

import { Logo } from "@/components/common/logo";
import { SocialIcon, type SocialIconName } from "@/components/common/social-icons";
import { Container } from "@/components/ui/container";
import { contactDetails, footerNav, socialLinks } from "@/data/site";

/**
 * Copyright year.
 *
 * `new Date()` cannot be read during prerendering under Cache Components, so
 * it lives in a `cacheLife('max')` entry — a value that effectively never
 * changes until the next year.
 */
async function getCopyrightYear(): Promise<number> {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

/** Global site footer: brand, quick links, support details and disclaimers. */
export async function SiteFooter() {
  const year = await getCopyrightYear();

  return (
    <footer className="border-t border-border bg-surface-muted">
      <Container className="py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.4fr_repeat(3,minmax(0,1fr))]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              CareSync connects patients with credential-verified specialists for online and in-person
              consultations, with scheduling, records and prescriptions in one place.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm">
              <li className="flex items-start gap-2.5 text-muted-foreground">
                <Phone className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
                <span>
                  Appointment helpline{" "}
                  <a
                    href={`tel:${contactDetails.appointmentHelpline.replace(/\s+/g, "")}`}
                    className="inline-flex min-h-11 items-center font-medium text-foreground underline-offset-4 hover:underline xl:min-h-0"
                  >
                    {contactDetails.appointmentHelpline}
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-2.5 text-muted-foreground">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
                <a
                  href={`mailto:${contactDetails.supportEmail}`}
                  className="inline-flex min-h-11 items-center font-medium text-foreground underline-offset-4 hover:underline xl:min-h-0"
                >
                  {contactDetails.supportEmail}
                </a>
              </li>
              <li className="flex items-start gap-2.5 text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden="true" />
                <span>{contactDetails.headOffice.lines.join(", ")}</span>
              </li>
            </ul>

            <ul className="mt-6 flex items-center gap-2">
              {socialLinks.map((social) => (
                <li key={social.icon}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="grid size-11 place-items-center rounded-md border border-border bg-surface text-ink-600 transition-colors hover:border-primary-300 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 xl:size-9 dark:text-ink-300"
                  >
                    <SocialIcon name={social.icon as SocialIconName} className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {footerNav.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-sm font-semibold tracking-tight">{group.title}</h2>
              <ul className="mt-2 space-y-1.5 sm:mt-4 sm:space-y-2.5">
                {group.links.map((link) => (
                  <li key={`${group.title}-${link.href}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline xl:min-h-0"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 rounded-lg border border-warning-500/30 bg-warning-50 p-4 dark:bg-warning-700/10">
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-warning-700 dark:text-warning-100">
            Medical disclaimer
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-warning-700 dark:text-warning-100">
            CareSync helps you find and book licensed practitioners; it does not provide medical advice,
            diagnosis or emergency care. Information shown here is not a substitute for consultation with a
            qualified clinician. In an emergency, call{" "}
            <strong className="font-semibold">{contactDetails.emergencyAmbulance}</strong> (ambulance) or{" "}
            <strong className="font-semibold">{contactDetails.nationalHealthLine}</strong> (national health
            line) immediately.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            © {year} CareSync Health Technologies. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Registered medical practitioners are verified before listing. Fees are set by each practitioner.
          </p>
        </div>
      </Container>
    </footer>
  );
}
