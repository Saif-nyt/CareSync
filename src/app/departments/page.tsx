import { ArrowRight, Stethoscope } from "lucide-react";
import Link from "next/link";

import { getDepartmentIcon } from "@/components/common/icon-registry";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { departments } from "@/data/departments";

export const metadata = {
  title: "Clinics & departments",
  description:
    "Explore CareSync departments — cardiology, neurology, pediatrics, dermatology, orthopedics and general medicine — and the conditions each one treats.",
};

export default function DepartmentsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Clinics &amp; departments"
        title="Start with the area of care you need"
        description="Six departments, each staffed by credential-verified specialists across online and in-person clinics in Bangladesh."
      />

      <Container className="py-10 sm:py-14">
        <ul className="grid gap-6 lg:grid-cols-2">
          {departments.map((department) => {
            const Icon = getDepartmentIcon(department.icon);

            return (
              <li key={department.slug}>
                <article className="flex h-full flex-col rounded-lg border border-border bg-surface p-6 shadow-card">
                  <div className="flex items-start gap-4">
                    <span className="grid size-12 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold tracking-tight">{department.name}</h2>
                      <p className="mt-0.5 text-xs font-medium uppercase tracking-[0.1em] text-primary-700 dark:text-primary-400">
                        {department.tagline}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {department.description}
                  </p>

                  <div className="mt-5">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Commonly treated
                    </h3>
                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {department.conditions.map((condition) => (
                        <li key={condition}>
                          <Badge tone="neutral">{condition}</Badge>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-border pt-5">
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Stethoscope className="size-3.5" aria-hidden="true" />
                      {department.specialistCount} specialists
                    </span>
                    <Link
                      href={{ pathname: "/specialists", query: { department: department.slug } }}
                      className="inline-flex items-center gap-1.5 rounded text-sm font-semibold text-primary-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 dark:text-primary-400"
                    >
                      View specialists
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </Container>
    </>
  );
}
