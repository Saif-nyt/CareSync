"use client";

import { Building2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { DepartmentIcon } from "@/components/common/icon-registry";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import type { Department } from "@/lib/api";
import {
  createDepartment,
  deleteDepartment,
  getDepartments,
  updateDepartment,
} from "@/lib/endpoints";
import { describeError, useAsyncData } from "@/lib/use-async-data";

const ICON_OPTIONS = [
  { value: "HeartPulse", label: "Heart & pulse" },
  { value: "Brain", label: "Brain" },
  { value: "Baby", label: "Baby & child" },
  { value: "Sparkles", label: "Skin & sparkles" },
  { value: "Bone", label: "Bone & joint" },
  { value: "Stethoscope", label: "Stethoscope" },
];

interface DepartmentDraft {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  icon: string;
  conditions: string;
}

const EMPTY_DRAFT: DepartmentDraft = {
  name: "",
  slug: "",
  tagline: "",
  description: "",
  icon: "Stethoscope",
  conditions: "",
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function splitConditions(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function draftFrom(department: Department): DepartmentDraft {
  return {
    name: department.name,
    slug: department.slug,
    tagline: department.tagline,
    description: department.description,
    icon: department.icon,
    conditions: department.conditions.join(", "),
  };
}

export function AdminDepartments() {
  const { toast } = useToast();
  const { data, error, isLoading, reload, setData } = useAsyncData<Department[]>(
    async () => (await getDepartments()).items,
    "admin-departments",
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<DepartmentDraft>(EMPTY_DRAFT);
  const [slugEdited, setSlugEdited] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isEditing = Boolean(editingId);

  function openCreate() {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setSlugEdited(false);
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(department: Department) {
    setEditingId(department._id);
    setDraft(draftFrom(department));
    setSlugEdited(true);
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function closeForm() {
    if (isSaving) return;
    setFormOpen(false);
    setEditingId(null);
    setFieldErrors({});
    setFormError(null);
  }

  function clearFieldError(key: string) {
    setFieldErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function validateDraft(): Record<string, string> {
    const errors: Record<string, string> = {};
    const conditions = splitConditions(draft.conditions);

    if (draft.name.trim().length < 2) errors.name = "Enter a department name (2–80 characters).";
    if (draft.name.trim().length > 80) errors.name = "Keep the name to 80 characters.";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug.trim())) {
      errors.slug = "Use lowercase letters, numbers and single hyphens, e.g. general-medicine.";
    }
    if (draft.slug.trim().length > 80) errors.slug = "Keep the slug to 80 characters.";
    if (draft.tagline.trim().length < 2) errors.tagline = "Enter a short tagline.";
    if (draft.tagline.trim().length > 120) errors.tagline = "Keep the tagline to 120 characters.";
    if (draft.description.trim().length < 10) {
      errors.description = "Write a description of at least 10 characters.";
    }
    if (draft.description.trim().length > 600) {
      errors.description = "Keep the description to 600 characters.";
    }
    if (!draft.icon) errors.icon = "Choose an icon.";
    if (conditions.length > 12) errors.conditions = "Add at most 12 conditions.";
    if (conditions.some((condition) => condition.length < 2)) {
      errors.conditions = "Each condition must be at least 2 characters.";
    }
    if (conditions.some((condition) => condition.length > 60)) {
      errors.conditions = "Each condition must be 60 characters or fewer.";
    }

    return errors;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateDraft();
    setFieldErrors(errors);
    setFormError(null);

    if (Object.keys(errors).length > 0) {
      setFormError("Please correct the highlighted fields.");
      return;
    }

    const payload = {
      name: draft.name.trim(),
      slug: draft.slug.trim(),
      tagline: draft.tagline.trim(),
      description: draft.description.trim(),
      icon: draft.icon,
      conditions: splitConditions(draft.conditions),
    };

    setIsSaving(true);
    try {
      if (editingId) {
        const updated = await updateDepartment(editingId, payload);
        setData((current) =>
          current
            ? current
                .map((item) => (item._id === updated._id ? updated : item))
                .sort((a, b) => a.name.localeCompare(b.name))
            : current,
        );
        toast({ tone: "success", title: "Department updated" });
      } else {
        const created = await createDepartment(payload);
        setData((current) =>
          current
            ? [...current, created].sort((a, b) => a.name.localeCompare(b.name))
            : [created],
        );
        toast({ tone: "success", title: "Department created" });
      }
      setFormOpen(false);
      setEditingId(null);
    } catch (cause) {
      const message = describeError(cause);
      setFormError(message);
      toast({ tone: "error", title: "Could not save the department", description: message });
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteDepartment(deleteTarget._id);
      setData((current) =>
        current ? current.filter((item) => item._id !== deleteTarget._id) : current,
      );
      toast({ tone: "success", title: "Department deleted", description: deleteTarget.name });
      setDeleteTarget(null);
    } catch (cause) {
      const message = describeError(cause);
      setDeleteError(message);
      toast({ tone: "error", title: "Could not delete the department", description: message });
    } finally {
      setIsDeleting(false);
    }
  }

  const departments = data ?? [];

  return (
    <DashboardShell
      workspace="admin"
      title="Departments"
      description="Specialties that organise specialist search, practitioner profiles and department landing pages."
      actions={
        !formOpen ? (
          <Button size="md" onClick={openCreate}>
            <Plus className="size-4" aria-hidden="true" />
            New department
          </Button>
        ) : null
      }
    >
      {isLoading && !data ? (
        <LoadingPanel rows={4} />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : (
        <div
          className={
            formOpen
              ? "grid grid-cols-1 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start"
              : "flex flex-col gap-6"
          }
        >
          {formOpen ? (
            <Card className="lg:sticky lg:top-24">
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>{isEditing ? "Edit department" : "New department"}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {isEditing
                      ? "Update the public description, icon or conditions."
                      : "Create a specialty for search and practitioner profiles."}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={closeForm}
                  disabled={isSaving}
                  aria-label="Close form"
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </CardHeader>
              <CardContent>
                <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                  <div className="flex items-center gap-3 rounded-md border border-border bg-surface-muted p-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                      <DepartmentIcon name={draft.icon} className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {draft.name.trim() || "Department name"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {draft.tagline.trim() || "Short tagline"}
                      </p>
                    </div>
                  </div>

                  <Field label="Name" htmlFor="department-name" required error={fieldErrors.name}>
                    <Input
                      id="department-name"
                      value={draft.name}
                      onChange={(event) => {
                        const name = event.target.value;
                        setDraft((current) => ({
                          ...current,
                          name,
                          slug: !isEditing && !slugEdited ? slugify(name) : current.slug,
                        }));
                        clearFieldError("name");
                      }}
                      aria-invalid={Boolean(fieldErrors.name)}
                      placeholder="e.g. General Medicine"
                    />
                  </Field>

                  <Field
                    label="Slug"
                    htmlFor="department-slug"
                    required
                    error={fieldErrors.slug}
                    hint="Used in URLs and filters. Lowercase letters, numbers and hyphens."
                  >
                    <Input
                      id="department-slug"
                      value={draft.slug}
                      onChange={(event) => {
                        setSlugEdited(true);
                        setDraft({ ...draft, slug: event.target.value });
                        clearFieldError("slug");
                      }}
                      aria-invalid={Boolean(fieldErrors.slug)}
                      placeholder="general-medicine"
                    />
                  </Field>

                  <Field
                    label="Tagline"
                    htmlFor="department-tagline"
                    required
                    error={fieldErrors.tagline}
                  >
                    <Input
                      id="department-tagline"
                      value={draft.tagline}
                      onChange={(event) => {
                        setDraft({ ...draft, tagline: event.target.value });
                        clearFieldError("tagline");
                      }}
                      aria-invalid={Boolean(fieldErrors.tagline)}
                      placeholder="Everyday adult health"
                    />
                  </Field>

                  <Field label="Icon" htmlFor="department-icon" required error={fieldErrors.icon}>
                    <Select
                      id="department-icon"
                      value={draft.icon}
                      onChange={(event) => setDraft({ ...draft, icon: event.target.value })}
                    >
                      {ICON_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Description"
                    htmlFor="department-description"
                    required
                    error={fieldErrors.description}
                  >
                    <Textarea
                      id="department-description"
                      value={draft.description}
                      onChange={(event) => {
                        setDraft({ ...draft, description: event.target.value });
                        clearFieldError("description");
                      }}
                      aria-invalid={Boolean(fieldErrors.description)}
                      placeholder="What this department diagnoses and treats."
                    />
                  </Field>

                  <Field
                    label="Common conditions"
                    htmlFor="department-conditions"
                    error={fieldErrors.conditions}
                    hint="Separate with commas. Up to 12 conditions."
                  >
                    <Input
                      id="department-conditions"
                      value={draft.conditions}
                      onChange={(event) => {
                        setDraft({ ...draft, conditions: event.target.value });
                        clearFieldError("conditions");
                      }}
                      aria-invalid={Boolean(fieldErrors.conditions)}
                      placeholder="Fever, Diabetes, Thyroid"
                    />
                  </Field>

                  {formError ? (
                    <p
                      role="alert"
                      className="rounded-md border border-danger-500/30 bg-danger-50 p-3 text-sm text-danger-700 dark:bg-danger-700/10 dark:text-danger-100"
                    >
                      {formError}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={isSaving}>
                      <Save className="size-4" aria-hidden="true" />
                      {isSaving
                        ? "Saving…"
                        : isEditing
                          ? "Save changes"
                          : "Create department"}
                    </Button>
                    <Button variant="outline" onClick={closeForm} disabled={isSaving}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          <div>
            {departments.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No departments yet"
                description="Create the first department so practitioners have a specialty to join and patients can browse by condition."
                action={
                  <Button onClick={openCreate}>
                    <Plus className="size-4" aria-hidden="true" />
                    New department
                  </Button>
                }
              />
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {departments.map((department) => {
                  return (
                    <li
                      key={department._id}
                      className="flex flex-col rounded-lg border border-border bg-surface p-5 shadow-card"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                            <DepartmentIcon name={department.icon} className="size-5" />
                          </span>
                          <div className="min-w-0">
                            <h2 className="text-base font-semibold tracking-tight">
                              {department.name}
                            </h2>
                            <p className="text-xs text-muted-foreground">{department.tagline}</p>
                          </div>
                        </div>
                        <Badge tone="neutral">/{department.slug}</Badge>
                      </div>

                      <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">
                        {department.description}
                      </p>

                      {department.conditions.length > 0 ? (
                        <ul className="mt-4 flex flex-wrap gap-1.5">
                          {department.conditions.map((condition) => (
                            <li key={condition}>
                              <Badge tone="primary">{condition}</Badge>
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
                        <Button variant="outline" size="sm" onClick={() => openEdit(department)}>
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setDeleteTarget(department);
                            setDeleteError(null);
                          }}
                          className="text-danger-700 dark:text-danger-300"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? "department"}?`}
        description="This removes the department from public navigation and specialist filters. Departments that still have practitioners attached cannot be deleted until those profiles are reassigned."
        confirmLabel="Delete department"
        tone="danger"
        isConfirming={isDeleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      >
        {deleteError ? (
          <p
            role="alert"
            className="rounded-md border border-danger-500/30 bg-danger-50 p-3 text-sm text-danger-700 dark:bg-danger-700/10 dark:text-danger-100"
          >
            {deleteError}
          </p>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}
