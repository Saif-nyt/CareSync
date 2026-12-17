import { MapPin, Search } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

/**
 * Specialist lookup.
 *
 * A native GET form rather than a JS handler: it navigates to the catalogue
 * with the filters in the query string, works before hydration and keeps the
 * search usable for keyboard and assistive-technology users without extra
 * client JavaScript.
 */
export function HeroSearch({ departments }: { departments: Array<{ slug: string; name: string }> }) {
  return (
    <form action="/specialists" method="get" role="search" className="mt-7 w-full max-w-3xl">
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-2 shadow-card sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <label htmlFor="hero-search-q" className="sr-only">
            Search by specialist name, condition or city
          </label>
          <Input
            id="hero-search-q"
            name="q"
            type="search"
            placeholder="Search a specialist, condition or city"
            autoComplete="off"
            className="border-transparent pl-10 focus:border-primary-500 hover:border-transparent"
          />
        </div>

        <div className="relative sm:w-56">
          <MapPin
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <label htmlFor="hero-search-department" className="sr-only">
            Department
          </label>
          <Select
            id="hero-search-department"
            name="department"
            defaultValue=""
            className="border-transparent pl-10 hover:border-transparent"
          >
            <option value="">All departments</option>
            {departments.map((department) => (
              <option key={department.slug} value={department.slug}>
                {department.name}
              </option>
            ))}
          </Select>
        </div>

        <button type="submit" className={buttonClasses({ size: "md", className: "sm:px-7" })}>
          Search
        </button>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Try <span className="font-medium text-foreground">cardiology</span>,{" "}
        <span className="font-medium text-foreground">migraine</span> or{" "}
        <span className="font-medium text-foreground">Chattogram</span>.
      </p>
    </form>
  );
}
