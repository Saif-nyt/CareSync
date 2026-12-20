"use client";

import { CheckCircle2, Inbox, Mail, MessageSquare } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import type { ContactTicket } from "@/lib/api";
import { listContactTickets, resolveContactTicket } from "@/lib/endpoints";
import { formatDateTime } from "@/lib/format";
import { describeError, useAsyncData } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

type TicketFilter = "ALL" | "OPEN" | "RESOLVED";

const FILTERS: Array<{ value: TicketFilter; label: string }> = [
  { value: "ALL", label: "All tickets" },
  { value: "OPEN", label: "Open" },
  { value: "RESOLVED", label: "Resolved" },
];

export function AdminMessages() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<TicketFilter>("ALL");
  const { data, error, isLoading, reload, setData } = useAsyncData<ContactTicket[]>(
    async () => (await listContactTickets()).items,
    "admin-contact-tickets",
  );

  const [target, setTarget] = useState<ContactTicket | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  async function confirmResolve() {
    if (!target) return;
    setIsWorking(true);
    setDialogError(null);
    try {
      const updated = await resolveContactTicket(target._id);
      setData((current) =>
        current ? current.map((item) => (item._id === updated._id ? updated : item)) : current,
      );
      toast({
        tone: "success",
        title: "Ticket resolved",
        description: `${target.subject} is now marked as resolved.`,
      });
      setTarget(null);
    } catch (cause) {
      const message = describeError(cause);
      setDialogError(message);
      toast({ tone: "error", title: "Could not resolve the ticket", description: message });
    } finally {
      setIsWorking(false);
    }
  }

  const tickets = data ?? [];
  const openCount = tickets.filter((ticket) => ticket.status === "OPEN").length;
  const resolvedCount = tickets.length - openCount;
  const visible = tickets.filter((ticket) => filter === "ALL" || ticket.status === filter);

  return (
    <DashboardShell
      workspace="admin"
      title="Support inbox"
      description="Messages submitted through the public contact form. Resolve a ticket once the sender has been helped."
      actions={
        <Button variant="outline" size="md" onClick={reload} disabled={isLoading}>
          Refresh inbox
        </Button>
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter support tickets"
          className="flex w-fit flex-wrap gap-1 rounded-lg border border-border bg-surface-muted p-1"
        >
          {FILTERS.map((option) => {
            const count =
              option.value === "ALL"
                ? tickets.length
                : option.value === "OPEN"
                  ? openCount
                  : resolvedCount;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={filter === option.value}
                onClick={() => setFilter(option.value)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium xl:min-h-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
                  filter === option.value
                    ? "bg-surface font-semibold text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
                <span className="rounded-full bg-ink-100 px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-ink-700 dark:bg-ink-800 dark:text-ink-200">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-sm text-muted-foreground">
          {openCount === 0
            ? "No open tickets"
            : `${openCount} open ticket${openCount === 1 ? "" : "s"} waiting for a reply`}
        </p>
      </div>

      {isLoading && !data ? (
        <LoadingPanel className="mt-6" rows={4} />
      ) : error && !data ? (
        <ErrorPanel className="mt-6" message={error} onRetry={reload} />
      ) : visible.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={Inbox}
          title={
            filter === "OPEN"
              ? "No open tickets"
              : filter === "RESOLVED"
                ? "No resolved tickets yet"
                : "The inbox is empty"
          }
          description="Messages sent through the public contact form appear here with the sender's email address."
        />
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {visible.map((ticket) => (
            <li
              key={ticket._id}
              className="rounded-lg border border-border bg-surface p-5 shadow-card"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold tracking-tight">{ticket.subject}</h2>
                    <Badge tone={ticket.status === "OPEN" ? "warning" : "success"}>
                      {ticket.status === "OPEN" ? "Open" : "Resolved"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ticket #{ticket._id.slice(0, 8).toUpperCase()} · {ticket.name} ·{" "}
                    {formatDateTime(ticket.createdAt)}
                  </p>
                  <a
                    href={`mailto:${ticket.email}?subject=${encodeURIComponent(
                      `Re: ${ticket.subject}`,
                    )}`}
                    className="mt-1.5 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary-700 underline-offset-4 hover:underline xl:min-h-0 dark:text-primary-400"
                  >
                    <Mail className="size-3.5" aria-hidden="true" />
                    {ticket.email}
                  </a>
                </div>

                {ticket.status === "OPEN" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setTarget(ticket);
                      setDialogError(null);
                    }}
                    className="shrink-0"
                  >
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    Mark resolved
                  </Button>
                ) : null}
              </div>

              <p className="mt-4 flex items-start gap-2 rounded-md bg-surface-muted p-4 text-sm leading-relaxed text-muted-foreground">
                <MessageSquare className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />
                <span className="whitespace-pre-line">{ticket.message}</span>
              </p>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title="Mark this ticket as resolved?"
        description={
          target
            ? `"${target.subject}" from ${target.name} will move to resolved. There is no reopen action in this release.`
            : undefined
        }
        confirmLabel="Mark resolved"
        tone="primary"
        isConfirming={isWorking}
        onConfirm={() => void confirmResolve()}
        onClose={() => {
          if (!isWorking) {
            setTarget(null);
            setDialogError(null);
          }
        }}
      >
        {dialogError ? (
          <p role="alert" className="text-sm font-medium text-danger-700 dark:text-danger-300">
            {dialogError}
          </p>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}
