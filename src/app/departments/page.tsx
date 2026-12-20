import { ArrowRight, Stethoscope } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { getDepartmentIcon } from "@/components/common/icon-registry";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import type { Department } from "@/lib/api";
import { serverGet } from "@/lib/server-api";

export const metadata = {
  title: "Clinics & departments",
  description:
    "Explore CareSync departments — cardiology, neurology, pediatrics, dermatology, orthopedics and general medicine — and the conditions each one treats.",
};

function DepartmentsSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {[0, 1, 2, 3].map((key) => (
        <li key={key}>
          <Skeleton className="h-72 rounded-lg" />
        </li>
      ))}
    </ul>
  );
}

async function DepartmentsList() {
  const data = await serverGet<{ items: Department[] }>("/api/departments");
  const departments = data?.items ?? [];

  if (departments.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-10 text-center">
        <p className="text-sm font-medium">Departments could not be loaded</p>
        <p className="mt-1.5 text-sm text-muted-foreground">
          The CareSync API did not respond. Please refresh in a moment.
        </p>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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

              {department.conditions.length > 0 ? (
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
              ) : null}

              <div className="mt-6 flex items-center justify-between border-t border-border pt-5">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Stethoscope className="size-3.5" aria-hidden="true" />
                  Specialists listed in this department
                </span>
                <Link
                  href={{ pathname: "/specialists", query: { department: department.slug } }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded text-sm font-semibold text-primary-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 xl:min-h-0 dark:text-primary-400"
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
  );
}

export default function DepartmentsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Clinics &amp; departments"
        title="Start with the area of care you need"
        description="Departments list the conditions their specialists commonly treat. Every practitioner you find from here has passed credential review."
      />

      <Container className="py-10 sm:py-14">
        <Suspense fallback={<DepartmentsSkeleton />}>
          <DepartmentsList />
        </Suspense>
      </Container>
    </>
  );
}
