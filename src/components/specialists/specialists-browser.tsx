"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { SpecialistCard } from "@/components/specialists/specialist-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import { departments } from "@/data/departments";
import type { Specialist } from "@/data/types";
import { formatFee } from "@/lib/format";

type SortKey = "rating_desc" | "fee_asc" | "fee_desc" | "experience_desc";

const sortLabels: Record<SortKey, string> = {
  rating_desc: "Highest rated",
  fee_asc: "Fee: low to high",
  fee_desc: "Fee: high to low",
  experience_desc: "Most experienced",
};

export interface SpecialistsBrowserProps {
  specialists: Specialist[];
}

/**
 * Catalogue filtering.
 *
 * Filtering happens on the client while the dataset is a placeholder. The
 * production path is the compound query on `GET /api/doctors/search`
 * (department + min/max fee + location + sort + skip/limit — challenge CH-4);
 * the control contract below is written to match those query parameters.
 */
export function SpecialistsBrowser({ specialists }: SpecialistsBrowserProps) {
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [department, setDepartment] = useState(searchParams.get("department") ?? "");
  const [city, setCity] = useState("");
  const [maxFee, setMaxFee] = useState("");
  const [sort, setSort] = useState<SortKey>("rating_desc");

  const cities = useMemo(
    () => Array.from(new Set(specialists.map((item) => item.city))).sort(),
    [specialists],
  );

  const feeCeiling = useMemo(
    () => Math.max(...specialists.map((item) => item.feeBdt), 0),
    [specialists],
  );

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    const feeLimit = maxFee ? Number(maxFee) : Number.POSITIVE_INFINITY;

    const filtered = specialists.filter((specialist) => {
      if (department && specialist.departmentSlug !== department) return false;
      if (city && specialist.city !== city) return false;
      if (specialist.feeBdt > feeLimit) return false;

      if (!term) return true;

      return [
        specialist.name,
        specialist.headline,
        specialist.specialty,
        specialist.city,
        specialist.area,
        ...specialist.qualifications,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });

    return filtered.sort((a, b) => {
      switch (sort) {
        case "fee_asc":
          return a.feeBdt - b.feeBdt;
        case "fee_desc":
          return b.feeBdt - a.feeBdt;
        case "experience_desc":
          return b.experienceYears - a.experienceYears;
        case "rating_desc":
        default:
          return b.rating - a.rating || b.reviewCount - a.reviewCount;
      }
    });
  }, [specialists, query, department, city, maxFee, sort]);

  const hasFilters = Boolean(query || department || city || maxFee);

  function resetFilters() {
    setQuery("");
    setDepartment("");
    setCity("");
    setMaxFee("");
    setSort("rating_desc");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <aside aria-label="Filter specialists">
        <div className="rounded-lg border border-border bg-surface p-5 shadow-card lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="size-4 text-primary-600" aria-hidden="true" />
              Filters
            </h2>
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded text-xs font-medium text-primary-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 dark:text-primary-400"
              >
                <X className="size-3" aria-hidden="true" />
                Clear
              </button>
            ) : null}
          </div>

          <div className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="filter-query" className="text-sm font-medium">
                Search
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400"
                  aria-hidden="true"
                />
                <Input
                  id="filter-query"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Name, condition, qualification"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="filter-department" className="text-sm font-medium">
                Department
              </label>
              <Select
                id="filter-department"
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
              >
                <option value="">All departments</option>
                {departments.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="filter-city" className="text-sm font-medium">
                Location
              </label>
              <Select id="filter-city" value={city} onChange={(event) => setCity(event.target.value)}>
                <option value="">All locations</option>
                {cities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="filter-fee" className="text-sm font-medium">
                Maximum fee
              </label>
              <Select id="filter-fee" value={maxFee} onChange={(event) => setMaxFee(event.target.value)}>
                <option value="">Any fee</option>
                <option value="1200">Up to {formatFee(1200)}</option>
                <option value="1600">Up to {formatFee(1600)}</option>
                <option value="2000">Up to {formatFee(2000)}</option>
                <option value={String(feeCeiling)}>Up to {formatFee(feeCeiling)}</option>
              </Select>
            </div>
          </div>
        </div>
      </aside>

      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            <span className="font-semibold text-foreground">{results.length}</span>{" "}
            {results.length === 1 ? "specialist" : "specialists"} match your filters
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-sort" className="text-sm text-muted-foreground">
              Sort by
            </label>
            <Select
              id="filter-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="w-48"
            >
              {(Object.keys(sortLabels) as SortKey[]).map((key) => (
                <option key={key} value={key}>
                  {sortLabels[key]}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {results.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={Search}
            title="No specialists match those filters"
            description="Try widening the fee range, choosing a different department, or clearing the search term."
            action={<Button onClick={resetFilters}>Clear all filters</Button>}
          />
        ) : (
          <ul className="mt-6 grid gap-6 sm:grid-cols-2">
            {results.map((specialist) => (
              <li key={specialist.id} className="h-full">
                <SpecialistCard specialist={specialist} />
              </li>
            ))}
          </ul>
        )}

        <p className="mt-8 rounded-md border border-dashed border-border-strong bg-surface-muted p-4 text-xs leading-relaxed text-muted-foreground">
          Filtering currently runs against a small in-browser sample. It will move to the server-side
          compound query (pagination, sorting and fee/location filters) when the catalogue API is connected —
          the controls are already wired to those parameters.
        </p>
      </div>
    </div>
  );
}
