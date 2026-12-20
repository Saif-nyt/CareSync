"use client";

import { ChevronDown, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { SpecialistCard } from "@/components/specialists/specialist-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, type DoctorSummary, type Paginated } from "@/lib/api";
import { searchDoctors } from "@/lib/endpoints";
import { formatFee } from "@/lib/format";
import { cn } from "@/lib/utils";

type SortKey = "rating_desc" | "fee_asc" | "fee_desc" | "newest";

const sortLabels: Record<SortKey, string> = {
  rating_desc: "Highest rated",
  fee_asc: "Fee: low to high",
  fee_desc: "Fee: high to low",
  newest: "Recently joined",
};

const PAGE_SIZE = 9;

export interface SpecialistsBrowserProps {
  departments: Array<{ slug: string; name: string }>;
}

/**
 * Catalogue browser.
 *
 * Every filter is sent to `GET /api/doctors/search`, which performs the compound
 * query, allow-listed sorting and server-side skip/limit (challenge CH-4). The
 * component keeps only the filter and page state; the initial filters come from
 * the URL so links from the homepage and department cards work.
 */
export function SpecialistsBrowser({ departments }: SpecialistsBrowserProps) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialDepartment = searchParams.get("department") ?? "";

  const [query, setQuery] = useState(initialQuery);
  const [department, setDepartment] = useState(initialDepartment);
  const [location, setLocation] = useState("");
  const [maxFee, setMaxFee] = useState("");
  const [sort, setSort] = useState<SortKey>("rating_desc");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  // Collapsed by default on phones so the first screen shows results, not a
  // full-height filter form. Always expanded from `lg` up via CSS.
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [result, setResult] = useState<Paginated<DoctorSummary> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce free-text so typing does not fire a request per keystroke.
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function run() {
      try {
        const data = await searchDoctors(
          {
            q: debouncedQuery || undefined,
            department: department || undefined,
            location: location || undefined,
            maxFee: maxFee ? Number(maxFee) : undefined,
            sort,
            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        );
        if (!active) return;
        setResult(data);
        setError(null);
      } catch (cause) {
        // Ignore superseded/aborted requests so stale pages can never overwrite
        // the current filter's result set.
        if (!active || controller.signal.aborted) return;
        setError(cause instanceof ApiError ? cause.message : "Search failed.");
      } finally {
        if (active) setIsLoading(false);
      }
    }

    // Loading state is set for the new request before it starts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoading(true);
    void run();

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedQuery, department, location, maxFee, sort, page, reloadKey]);

  // If the eligible result set shrinks (e.g. a doctor is suspended while the
  // user is on a later page), step back to the last valid page.
  useEffect(() => {
    if (!isLoading && result && page > result.totalPages) {
      // Derived correction after a server response, not a render-time loop.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPage(result.totalPages);
    }
  }, [isLoading, result, page]);

  const hasFilters = Boolean(query || department || location || maxFee);
  const activeFilterCount = [query, department, location, maxFee].filter(Boolean).length;

  const locations = useMemo(
    () => ["Dhaka", "Chattogram", "Sylhet", "Khulna", "Rajshahi", "Cumilla"],
    [],
  );

  function clearFilters() {
    setQuery("");
    setDepartment("");
    setLocation("");
    setMaxFee("");
    setSort("rating_desc");
    setPage(1);
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Filter specialists">
        <div className="rounded-lg border border-border bg-surface p-5 shadow-card lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <h2 className="hidden items-center gap-2 text-sm font-semibold lg:flex">
              <SlidersHorizontal className="size-4 text-primary-600" aria-hidden="true" />
              Filters
            </h2>
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="specialist-filters"
              className="-mx-1 flex min-h-11 items-center gap-2 rounded-md px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 lg:hidden"
            >
              <SlidersHorizontal className="size-4 text-primary-600" aria-hidden="true" />
              Filters
              {activeFilterCount > 0 ? (
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary-600 text-[11px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              ) : null}
              <ChevronDown
                className={cn(
                  "size-4 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                  filtersOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="-mr-2 inline-flex min-h-11 items-center gap-1 rounded px-2 text-xs font-medium text-primary-700 underline-offset-4 hover:underline dark:text-primary-400"
              >
                <X className="size-3" aria-hidden="true" />
                Clear
              </button>
            ) : null}
          </div>

          <div
            id="specialist-filters"
            className={cn(
              "mt-5 flex-col gap-4",
              filtersOpen ? "flex" : "hidden lg:flex",
            )}
          >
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
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Name, condition, city"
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
                onChange={(event) => {
                  setDepartment(event.target.value);
                  setPage(1);
                }}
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
              <label htmlFor="filter-location" className="text-sm font-medium">
                Location
              </label>
              <Select
                id="filter-location"
                value={location}
                onChange={(event) => {
                  setLocation(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All locations</option>
                {locations.map((item) => (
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
              <Select
                id="filter-fee"
                value={maxFee}
                onChange={(event) => {
                  setMaxFee(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">Any fee</option>
                <option value="1200">Up to {formatFee(1200)}</option>
                <option value="1600">Up to {formatFee(1600)}</option>
                <option value="2000">Up to {formatFee(2000)}</option>
                <option value="3000">Up to {formatFee(3000)}</option>
              </Select>
            </div>
          </div>
        </div>
      </aside>

      <div aria-busy={isLoading}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            {isLoading ? (
              "Searching…"
            ) : (
              <>
                <span className="font-semibold text-foreground">{result?.total ?? 0}</span>{" "}
                {result?.total === 1 ? "specialist" : "specialists"} available
              </>
            )}
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-sort" className="text-sm text-muted-foreground">
              Sort by
            </label>
            <Select
              id="filter-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as SortKey);
                setPage(1);
              }}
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

        {error ? (
          <div className="mt-8 rounded-lg border border-danger-500/30 bg-danger-50 p-4 dark:bg-danger-700/10">
            <p className="text-sm text-danger-700 dark:text-danger-100">{error}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setReloadKey((k) => k + 1)}>
              Try again
            </Button>
          </div>
        ) : isLoading ? (
          <ul className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {[0, 1, 2, 3].map((key) => (
              <li key={key}>
                <Skeleton className="h-72 rounded-lg" />
              </li>
            ))}
          </ul>
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={Search}
            title="No specialists match those filters"
            description="Try widening the fee range, choosing a different department or clearing the search term."
            action={<Button onClick={clearFilters}>Clear all filters</Button>}
          />
        ) : (
          <>
            <ul className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {result.items.map((specialist) => (
                <li key={specialist._id} className="h-full">
                  <SpecialistCard specialist={specialist} />
                </li>
              ))}
            </ul>

            {result.totalPages > 1 ? (
              <nav
                aria-label="Pagination"
                className="mt-8 flex items-center justify-between border-t border-border pt-5"
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Previous
                </Button>
                <p className="text-sm text-muted-foreground">
                  Page {result.page} of {result.totalPages}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= result.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </nav>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
