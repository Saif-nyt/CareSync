"use client";

import { Search, ShieldOff, UserCheck, UserCog, Users } from "lucide-react";
import { useEffect, useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import type { AdminUser } from "@/lib/api";
import {
  changeUserRole,
  listUsers,
  reactivateUser,
  suspendUser,
} from "@/lib/endpoints";
import { formatDate } from "@/lib/format";
import { PROVIDER_TYPE_LABELS, ROLE_LABELS, ROLE_TONES, type Role } from "@/lib/roles";
import { useAuth } from "@/lib/session";
import { describeError, useAsyncData } from "@/lib/use-async-data";

const ROLE_OPTIONS: Role[] = ["USER", "OPERATOR", "ADMIN"];

type PendingAction =
  | { kind: "ROLE"; user: AdminUser; role: Role }
  | { kind: "SUSPEND"; user: AdminUser }
  | { kind: "REACTIVATE"; user: AdminUser };

function accountStatus(user: AdminUser): "ACTIVE" | "SUSPENDED" {
  return user.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE";
}

export function AdminUsers() {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | Role>("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const { data, error, isLoading, reload, setData } = useAsyncData<AdminUser[]>(
    async () => {
      const result = await listUsers({
        q: debouncedQuery || undefined,
        role: roleFilter || undefined,
      });
      return result.items;
    },
    JSON.stringify({ q: debouncedQuery, role: roleFilter }),
  );

  const [action, setAction] = useState<PendingAction | null>(null);
  const [reason, setReason] = useState("");
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  function openAction(next: PendingAction) {
    setAction(next);
    setReason("");
    setDialogError(null);
  }

  function closeDialog() {
    if (isWorking) return;
    setAction(null);
    setReason("");
    setDialogError(null);
  }

  async function confirmAction() {
    if (!action) return;
    const target = action.user;

    if (action.kind === "SUSPEND" && reason.trim().length < 3) {
      setDialogError("Give a short reason (at least 3 characters).");
      return;
    }

    setIsWorking(true);
    setDialogError(null);
    try {
      if (action.kind === "ROLE") {
        const result = await changeUserRole(target._id, action.role);
        setData((current) =>
          current
            ? current.map((item) =>
                item._id === target._id ? { ...item, role: result.role as Role } : item,
              )
            : current,
        );
        toast({
          tone: "success",
          title: "Role updated",
          description: `${target.name} is now ${ROLE_LABELS[action.role]}.`,
        });
      } else if (action.kind === "SUSPEND") {
        await suspendUser(target._id, reason.trim());
        setData((current) =>
          current
            ? current.map((item) =>
                item._id === target._id ? { ...item, status: "SUSPENDED" as const } : item,
              )
            : current,
        );
        toast({
          tone: "success",
          title: "Account suspended",
          description: `${target.name} can no longer sign in or appear in public search.`,
        });
      } else {
        await reactivateUser(target._id);
        setData((current) =>
          current
            ? current.map((item) =>
                item._id === target._id ? { ...item, status: "ACTIVE" as const } : item,
              )
            : current,
        );
        toast({
          tone: "success",
          title: "Account reactivated",
          description: `${target.name} can sign in again.`,
        });
      }
      setAction(null);
      setReason("");
    } catch (cause) {
      const message = describeError(cause);
      setDialogError(message);
      toast({
        tone: "error",
        title: "Could not update the account",
        description: message,
      });
    } finally {
      setIsWorking(false);
    }
  }

  const items = data ?? [];

  const dialogTitle =
    action?.kind === "ROLE"
      ? `Change role to ${ROLE_LABELS[action.role]}?`
      : action?.kind === "SUSPEND"
        ? `Suspend ${action.user.name}?`
        : action?.kind === "REACTIVATE"
          ? `Reactivate ${action.user.name}?`
          : "";

  const dialogDescription =
    action?.kind === "ROLE"
      ? `${action.user.name} will move from ${ROLE_LABELS[action.user.role]} to ${ROLE_LABELS[action.role]}. Role changes take effect immediately and are recorded in the audit log.`
      : action?.kind === "SUSPEND"
        ? "The account loses access immediately. If this practitioner has a public listing it is hidden from search until reactivated. This is recorded in the audit log."
        : action?.kind === "REACTIVATE"
          ? "The account and any verified practitioner listing become active again. This is recorded in the audit log."
          : undefined;

  const dialogTone: "primary" | "danger" =
    action?.kind === "SUSPEND" || (action?.kind === "ROLE" && action.role === "USER")
      ? "danger"
      : "primary";

  return (
    <DashboardShell
      workspace="admin"
      title="User management"
      description="Search patient, operator and admin accounts. Change roles, suspend abusive or compromised accounts, and reactivate them later."
    >
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="admin-user-search"
            className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            Search accounts
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <Input
              id="admin-user-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or email"
              className="pl-10"
            />
          </div>
        </div>

        <div className="sm:w-48">
          <label
            htmlFor="admin-user-role-filter"
            className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            Filter by role
          </label>
          <Select
            id="admin-user-role-filter"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as "" | Role)}
            className="mt-1.5"
          >
            <option value="">All roles</option>
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </Select>
        </div>

        <Button variant="outline" onClick={reload} disabled={isLoading} className="sm:mb-px">
          Refresh
        </Button>
      </div>

      {error && !data ? (
        <ErrorPanel className="mt-6" message={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingPanel className="mt-6" rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={Users}
          title="No accounts match these filters"
          description="Try a different name, email or role filter. New accounts appear here immediately after sign-up."
        />
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Showing {items.length} account{items.length === 1 ? "" : "s"}
            {debouncedQuery || roleFilter ? " matching your filters" : ""}. The API returns up to 50
            accounts per search.
          </p>

          <ul className="flex flex-col gap-3">
            {items.map((user) => {
              const isSelf = currentUser?.id === user._id || currentUser?.email === user.email;
              const status = accountStatus(user);

              return (
                <li
                  key={user._id}
                  className="rounded-lg border border-border bg-surface p-4 shadow-card sm:p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-semibold tracking-tight">
                          {user.name}
                        </h2>
                        {isSelf ? <Badge tone="info">You</Badge> : null}
                        <Badge tone={ROLE_TONES[user.role]}>{ROLE_LABELS[user.role]}</Badge>
                        {user.providerType && user.role === "OPERATOR" ? (
                          <Badge tone="neutral">
                            {PROVIDER_TYPE_LABELS[
                              user.providerType as keyof typeof PROVIDER_TYPE_LABELS
                            ] ?? user.providerType}
                          </Badge>
                        ) : null}
                        <Badge tone={status === "SUSPENDED" ? "danger" : "success"}>
                          {status === "SUSPENDED" ? "Suspended" : "Active"}
                        </Badge>
                      </div>
                      <p className="mt-1 truncate text-sm text-muted-foreground">{user.email}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Joined {formatDate(user.createdAt)}
                        {user.verificationStatus
                          ? ` · Verification: ${user.verificationStatus.replace("_", " ").toLowerCase()}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:shrink-0">
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`role-${user._id}`}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          Role
                        </label>
                        <Select
                          id={`role-${user._id}`}
                          value={user.role}
                          disabled={isSelf || isWorking}
                          onChange={(event) => {
                            const nextRole = event.target.value as Role;
                            if (nextRole === user.role) return;
                            openAction({ kind: "ROLE", user, role: nextRole });
                          }}
                          className="h-11 w-40 text-base xl:h-9 xl:text-sm"
                        >
                          {ROLE_OPTIONS.map((role) => (
                            <option key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </option>
                          ))}
                        </Select>
                      </div>

                      {status === "ACTIVE" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isSelf || user.role === "ADMIN" || isWorking}
                          title={
                            isSelf
                              ? "You cannot suspend your own account"
                              : user.role === "ADMIN"
                                ? "Administrator accounts cannot be suspended"
                                : undefined
                          }
                          onClick={() => openAction({ kind: "SUSPEND", user })}
                          className="text-danger-700 dark:text-danger-300"
                        >
                          <ShieldOff className="size-4" aria-hidden="true" />
                          Suspend
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isWorking}
                          onClick={() => openAction({ kind: "REACTIVATE", user })}
                        >
                          <UserCheck className="size-4" aria-hidden="true" />
                          Reactivate
                        </Button>
                      )}
                    </div>
                  </div>

                  {isSelf ? (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <UserCog className="size-3.5" aria-hidden="true" />
                      You cannot change your own role or suspend your own account.
                    </p>
                  ) : user.role === "ADMIN" ? (
                    <p className="mt-3 text-xs text-muted-foreground">
                      Administrator accounts cannot be suspended from this screen.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(action)}
        title={dialogTitle}
        description={dialogDescription}
        confirmLabel={
          action?.kind === "ROLE"
            ? "Change role"
            : action?.kind === "SUSPEND"
              ? "Suspend account"
              : "Reactivate account"
        }
        cancelLabel="Cancel"
        tone={dialogTone}
        isConfirming={isWorking}
        confirmDisabled={action?.kind === "SUSPEND" && reason.trim().length < 3}
        onConfirm={() => void confirmAction()}
        onClose={closeDialog}
      >
        {action?.kind === "SUSPEND" ? (
          <Field
            label="Reason for suspension"
            htmlFor="suspend-reason"
            required
            error={dialogError ?? undefined}
            hint="Kept in the audit log and shown to the account when they try to sign in."
          >
            <Textarea
              id="suspend-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setDialogError(null);
              }}
              aria-invalid={Boolean(dialogError)}
              placeholder="e.g. Repeated abusive messages reported by patients"
            />
          </Field>
        ) : dialogError ? (
          <p role="alert" className="text-sm font-medium text-danger-700 dark:text-danger-300">
            {dialogError}
          </p>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}
