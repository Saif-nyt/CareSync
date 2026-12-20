import { ArrowRight, Building2 } from "lucide-react";
import Link from "next/link";

import { getDepartmentIcon } from "@/components/common/icon-registry";
import { Container, Section, SectionHeading } from "@/components/ui/container";
import type { Department } from "@/lib/api";
import { serverGet } from "@/lib/server-api";

/**
 * Browse by department, read from `GET /api/departments`.
 */
export async function DepartmentGrid() {
  const data = await serverGet<{ items: Department[] }>("/api/departments");
  const departments = data?.items ?? [];

  return (
    <Section id="departments" className="border-y border-border bg-surface-muted">
      <Container>
        <SectionHeading
          eyebrow="Browse by department"
          title="Start from the area of care you need"
          description="Each department lists the conditions its specialists commonly treat, so you can pick the right one without knowing the terminology."
          align="center"
        />

        {departments.length === 0 ? (
          <div className="mt-10 flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-strong bg-surface p-10 text-center">
            <Building2 className="size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium">Departments are not available right now</p>
            <p className="text-sm text-muted-foreground">
              The CareSync API did not respond. Please refresh in a moment.
            </p>
          </div>
        ) : (
          <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((department) => {
              const Icon = getDepartmentIcon(department.icon);

              return (
                <li key={department.slug}>
                  <Link
                    href={{ pathname: "/specialists", query: { department: department.slug } }}
                    className="group flex h-full flex-col rounded-lg border border-border bg-surface p-5 shadow-card transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-card-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 motion-reduce:hover:translate-y-0"
                  >
                    <span className="grid size-11 place-items-center rounded-md bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-100 dark:bg-primary-950 dark:text-primary-300">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>

                    <h3 className="mt-4 text-base font-semibold tracking-tight">{department.name}</h3>
                    <p className="mt-0.5 text-xs font-medium uppercase tracking-[0.1em] text-primary-700 dark:text-primary-400">
                      {department.tagline}
                    </p>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {department.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                      <span className="text-xs text-muted-foreground">
                        {department.conditions.length} conditions listed
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 dark:text-primary-400">
                        View
                        <ArrowRight
                          className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Container>
    </Section>
  );
}
