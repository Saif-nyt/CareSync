"use client";

import { FileClock, Search } from "lucide-react";
import { useState } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import type { AuditLog } from "@/lib/api";
import { listAuditLogs } from "@/lib/endpoints";
import { formatDateTime } from "@/lib/format";
import type { Tone } from "@/lib/roles";
import { useAsyncData } from "@/lib/use-async-data";

const ACTION_META: Record<string, { label: string; tone: Tone }> = {
  DOCTOR_VERIFIED: { label: "Practitioner verified", tone: "success" },
  DOCTOR_BADGE_VISIBILITY_CHANGED: { label: "Verification badge visibility changed", tone: "info" },
  DOCTOR_CLINIC_AFFILIATION_CHANGED: { label: "Clinic affiliation changed", tone: "info" },
  DOCTOR_REJECTED: { label: "Practitioner rejected", tone: "danger" },
  USER_ROLE_CHANGED: { label: "User role changed", tone: "accent" },
  USER_SUSPENDED: { label: "User suspended", tone: "danger" },
  USER_REACTIVATED: { label: "User reactivated", tone: "success" },
  DEPARTMENT_CREATED: { label: "Department created", tone: "info" },
  DEPARTMENT_UPDATED: { label: "Department updated", tone: "info" },
  DEPARTMENT_DELETED: { label: "Department deleted", tone: "danger" },
  REVIEW_HIDDEN: { label: "Review hidden", tone: "warning" },
  REVIEW_RESTORED: { label: "Review restored", tone: "success" },
  APPOINTMENT_OVERRIDDEN: { label: "Appointment overridden", tone: "warning" },
  APPOINTMENT_ATTENDANCE_MARKED: { label: "Attendance marked", tone: "success" },
  PATIENT_HISTORY_VIEWED: { label: "Patient history viewed", tone: "info" },
  CLINIC_VERIFIED: { label: "Clinic verified", tone: "success" },
  CLINIC_REJECTED: { label: "Clinic rejected", tone: "danger" },
};

function actionMeta(action: string): { label: string; tone: Tone } {
  return (
    ACTION_META[action] ?? {
      label: action.replace(/_/g, " ").toLowerCase(),
      tone: "neutral",
    }
  );
}

export function AdminAudit() {
  const { data, error, isLoading, reload } = useAsyncData<AuditLog[]>(
    async () => (await listAuditLogs()).items,
    "admin-audit-logs",
  );

  const [query, setQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const logs = data ?? [];
  const actions = Array.from(new Set(logs.map((entry) => entry.action))).sort();
  const needle = query.trim().toLowerCase();

  const visible = logs.filter((entry) => {
    if (actionFilter && entry.action !== actionFilter) return false;
    if (!needle) return true;
    const haystack = [
      entry.action,
      actionMeta(entry.action).label,
      entry.actorEmail,
      entry.targetType,
      entry.targetId,
      entry.reason ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });

  return (
    <DashboardShell
      workspace="admin"
      title="Audit log"
      description="Append-only record of administrative actions: practitioner and clinic verifications, role changes, suspensions, department changes, review moderation and appointment overrides."
      actions={
        <Button variant="outline" size="md" onClick={reload} disabled={isLoading}>
          Refresh log
        </Button>
      }
    >
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="audit-search"
            className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            Search log
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <Input
              id="audit-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search action, actor, target or reason"
              className="pl-10"
            />
          </div>
        </div>

        <div className="sm:w-64">
          <label
            htmlFor="audit-action-filter"
            className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            Action type
          </label>
          <Select
            id="audit-action-filter"
            value={actionFilter}
            onChange={(event) => setActionFilter(event.target.value)}
            className="mt-1.5"
          >
            <option value="">All actions</option>
            {actions.map((action) => (
              <option key={action} value={action}>
                {actionMeta(action).label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error && !data ? (
        <ErrorPanel className="mt-6" message={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingPanel className="mt-6" rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={FileClock}
          title={logs.length === 0 ? "No administrative actions yet" : "No log entries match"}
          description={
            logs.length === 0
              ? "Verification decisions, role changes, suspensions and department edits are recorded here as they happen."
              : "Try a different search term or action type."
          }
        />
      ) : (
        <div className="mt-6">
          <p className="mb-3 text-sm text-muted-foreground">
            Showing {visible.length} of {logs.length} most recent entr
            {logs.length === 1 ? "y" : "ies"}. Entries cannot be edited or deleted.
          </p>

          <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-card">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <caption className="sr-only">
                Administrative audit log entries, most recent first
              </caption>
              <thead>
                <tr className="border-b border-border bg-surface-muted text-xs uppercase tracking-[0.08em] text-muted-foreground">
                  <th scope="col" className="px-4 py-3 font-semibold">
                    When
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Action
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Actor
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Target
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Reason
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((entry) => {
                  const meta = actionMeta(entry.action);
                  return (
                    <tr
                      key={entry._id}
                      className="border-b border-border align-top last:border-0"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted-foreground">
                        {formatDateTime(entry.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                        <span className="font-medium">{entry.actorEmail}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="block text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                          {entry.targetType}
                        </span>
                        <span className="mt-0.5 block break-all font-mono text-xs">
                          {entry.targetId}
                        </span>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 text-muted-foreground">
                        {entry.reason || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
