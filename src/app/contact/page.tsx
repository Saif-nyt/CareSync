import { Clock, Mail, MapPin, Phone, Siren } from "lucide-react";

import { ContactForm } from "@/components/contact/contact-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container, Section } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { contactDetails } from "@/data/site";

export const metadata = {
  title: "Contact & support",
  description:
    "Reach the CareSync support team, appointment helpline, and Bangladesh emergency helplines. Send us a message or find our head office.",
};

/** Gulshan 1, Dhaka — used for the OpenStreetMap embed and the address block. */
const officeCoordinates = { lat: 23.7806, lon: 90.4154, zoom: 0.02 };

export default function ContactPage() {
  const bbox = [
    officeCoordinates.lon - officeCoordinates.zoom,
    officeCoordinates.lat - officeCoordinates.zoom / 2,
    officeCoordinates.lon + officeCoordinates.zoom,
    officeCoordinates.lat + officeCoordinates.zoom / 2,
  ].join("%2C");

  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${officeCoordinates.lat}%2C${officeCoordinates.lon}`;

  return (
    <>
      <PageHeader
        eyebrow="Contact &amp; support"
        title="Talk to a person who can help"
        description="Questions about a booking, a verification status or your account — our support team answers within one working day."
      />

      <Container className="grid grid-cols-1 gap-8 py-10 lg:grid-cols-[1.3fr_minmax(0,1fr)] sm:py-14">
        <section aria-labelledby="contact-form-heading">
          <h2 id="contact-form-heading" className="text-xl font-semibold tracking-tight">
            Send us a message
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Use this form for general enquiries, account questions and feedback. For medical concerns, please
            contact your practitioner directly or call the appointment helpline.
          </p>

          <div className="mt-6 rounded-lg border border-border bg-surface p-6 shadow-card">
            <ContactForm />
          </div>
        </section>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="size-4 text-primary-600" aria-hidden="true" />
                Appointment helpline
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1.5">
              <a
                href={`tel:${contactDetails.appointmentHelpline.replace(/\s+/g, "")}`}
                className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight underline-offset-4 hover:underline xl:min-h-0"
              >
                {contactDetails.appointmentHelpline}
              </a>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5" aria-hidden="true" />
                {contactDetails.appointmentHelplineHours}
              </p>
            </CardContent>
          </Card>

          <Card className="border-danger-500/40 bg-danger-50 dark:bg-danger-700/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-danger-700 dark:text-danger-100">
                <Siren className="size-4" aria-hidden="true" />
                Emergency
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm text-danger-700 dark:text-danger-100">
              <p className="leading-relaxed">
                CareSync does not provide emergency care. For a medical emergency, call the national service
                immediately.
              </p>
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-md bg-white/70 p-3 dark:bg-black/20">
                  <dt className="text-xs">Ambulance</dt>
                  <dd className="text-lg font-semibold tracking-tight">
                    <a href="tel:999" className="-mx-2 inline-flex min-h-11 items-center px-2 underline-offset-4 hover:underline sm:mx-0 xl:min-h-0 sm:px-0">
                      {contactDetails.emergencyAmbulance}
                    </a>
                  </dd>
                </div>
                <div className="rounded-md bg-white/70 p-3 dark:bg-black/20">
                  <dt className="text-xs">National health line</dt>
                  <dd className="text-lg font-semibold tracking-tight">
                    <a href="tel:16263" className="-mx-2 inline-flex min-h-11 items-center px-2 underline-offset-4 hover:underline sm:mx-0 xl:min-h-0 sm:px-0">
                      {contactDetails.nationalHealthLine}
                    </a>
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="size-4 text-primary-600" aria-hidden="true" />
                Email &amp; office
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <a
                href={`mailto:${contactDetails.supportEmail}`}
                className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline xl:min-h-0"
              >
                {contactDetails.supportEmail}
              </a>
              <p className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary-600" aria-hidden="true" />
                <span>
                  {contactDetails.headOffice.name}
                  <br />
                  {contactDetails.headOffice.lines.join(", ")}
                </span>
              </p>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5" aria-hidden="true" />
                {contactDetails.officeHours}
              </p>
            </CardContent>
          </Card>
        </div>
      </Container>

      <Section spacing="tight" className="pt-0">
        <Container>
          <h2 className="text-xl font-semibold tracking-tight">Find our head office</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {contactDetails.headOffice.lines[1]}, Dhaka — map data © OpenStreetMap contributors.
          </p>

          <div className="mt-5 overflow-hidden rounded-lg border border-border shadow-card">
            <iframe
              title="Map showing the CareSync head office in Gulshan, Dhaka"
              src={mapSrc}
              loading="lazy"
              className="h-[22rem] w-full border-0"
            />
          </div>
        </Container>
      </Section>
    </>
  );
}
