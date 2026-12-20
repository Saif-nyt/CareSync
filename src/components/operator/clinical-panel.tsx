"use client";

import { FilePlus2, Paperclip, Pill, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { AttachmentDownloads } from "@/components/records/attachment-downloads";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import type { ClinicalRecord, Prescription } from "@/lib/api";
import {
  createConsultationNote,
  createPrescription,
  getAppointmentRecords,
  type NewAttachmentInput,
} from "@/lib/endpoints";
import { formatDateTime } from "@/lib/format";
import { describeError, useAsyncData } from "@/lib/use-async-data";

interface PrescriptionItemDraft {
  medicine: string;
  dosage: string;
  duration: string;
  instructions: string;
}

const emptyItem: PrescriptionItemDraft = {
  medicine: "",
  dosage: "",
  duration: "",
  instructions: "",
};

interface RecordsData {
  records: ClinicalRecord[];
  prescriptions: Prescription[];
}

/**
 * Doctor-only clinical workspace for one appointment: existing notes and
 * prescriptions plus forms to add new ones. The API refuses clinic accounts
 * and enforces the treating-doctor check independently.
 */
export function AppointmentClinicalPanel({ appointmentId }: { appointmentId: string }) {
  const { toast } = useToast();
  const { data, error, isLoading, reload, setData } = useAsyncData<RecordsData>(
    async () => {
      const result = await getAppointmentRecords(appointmentId);
      return result;
    },
    `clinical-panel:${appointmentId}`,
  );

  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Secure consultation-note attachments (PDF / PNG / JPEG / WebP, max 1.5 MB, max 2).
  const [attachments, setAttachments] = useState<NewAttachmentInput[]>([]);
  const [attachmentLabel, setAttachmentLabel] = useState("");
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  function onPickAttachment(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setAttachmentError(null);

    if (attachments.length >= 2) {
      setAttachmentError("You can attach at most 2 files to a consultation note.");
      return;
    }
    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp"] as const;
    if (!allowed.includes(file.type as (typeof allowed)[number])) {
      setAttachmentError("Attachments must be PDF, PNG, JPEG or WebP files.");
      return;
    }
    if (file.size > 1_500_000) {
      setAttachmentError("Each attachment must be 1.5 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const base64 = result.includes(",") ? result.slice(result.indexOf(",") + 1) : result;
      if (!base64) {
        setAttachmentError("The file could not be read. Try another file.");
        return;
      }
      setAttachments((current) => [
        ...current,
        {
          label: attachmentLabel.trim() || file.name,
          fileName: file.name,
          mimeType: file.type as NewAttachmentInput["mimeType"],
          dataBase64: base64,
        },
      ]);
      setAttachmentLabel("");
    };
    reader.onerror = () => setAttachmentError("The file could not be read. Try another file.");
    reader.readAsDataURL(file);
  }

  const [items, setItems] = useState<PrescriptionItemDraft[]>([{ ...emptyItem }]);
  const [advice, setAdvice] = useState("");
  const [rxError, setRxError] = useState<string | null>(null);
  const [isSavingRx, setIsSavingRx] = useState(false);

  async function submitNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (diagnosis.trim().length < 3) {
      setNoteError("Enter a diagnosis of at least 3 characters.");
      return;
    }
    if (notes.trim().length < 10) {
      setNoteError("Write consultation notes of at least 10 characters.");
      return;
    }

    setIsSavingNote(true);
    setNoteError(null);
    try {
      const record = await createConsultationNote({
        appointmentId,
        diagnosis: diagnosis.trim(),
        notes: notes.trim(),
        followUp: followUp.trim() || undefined,
        ...(attachments.length > 0 ? { attachments } : {}),
      });
      setData((current) =>
        current
          ? { ...current, records: [record, ...current.records] }
          : { records: [record], prescriptions: [] },
      );
      setDiagnosis("");
      setNotes("");
      setFollowUp("");
      setAttachments([]);
      setAttachmentLabel("");
      setAttachmentError(null);
      toast({ tone: "success", title: "Consultation note saved" });
    } catch (cause) {
      const message = describeError(cause);
      setNoteError(message);
      toast({ tone: "error", title: "Could not save the note", description: message });
    } finally {
      setIsSavingNote(false);
    }
  }

  function updateItem(index: number, key: keyof PrescriptionItemDraft, value: string) {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item)),
    );
    setRxError(null);
  }

  async function submitPrescription(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const filled = items.filter(
      (item) =>
        item.medicine.trim() || item.dosage.trim() || item.duration.trim() || item.instructions.trim(),
    );

    if (filled.length === 0) {
      setRxError("Add at least one medicine to the prescription.");
      return;
    }

    for (const [index, item] of filled.entries()) {
      if (item.medicine.trim().length < 2) {
        setRxError(`Medicine ${index + 1}: enter the medicine name.`);
        return;
      }
      if (item.dosage.trim().length < 1) {
        setRxError(`Medicine ${index + 1}: enter the dosage.`);
        return;
      }
      if (item.duration.trim().length < 1) {
        setRxError(`Medicine ${index + 1}: enter the duration.`);
        return;
      }
    }

    setIsSavingRx(true);
    setRxError(null);
    try {
      const prescription = await createPrescription({
        appointmentId,
        items: filled.map((item) => ({
          medicine: item.medicine.trim(),
          dosage: item.dosage.trim(),
          duration: item.duration.trim(),
          instructions: item.instructions.trim() || undefined,
        })),
        advice: advice.trim() || undefined,
      });
      setData((current) =>
        current
          ? { ...current, prescriptions: [prescription, ...current.prescriptions] }
          : { records: [], prescriptions: [prescription] },
      );
      setItems([{ ...emptyItem }]);
      setAdvice("");
      toast({ tone: "success", title: "Prescription issued" });
    } catch (cause) {
      const message = describeError(cause);
      setRxError(message);
      toast({ tone: "error", title: "Could not issue the prescription", description: message });
    } finally {
      setIsSavingRx(false);
    }
  }

  if (isLoading && !data) {
    return <LoadingPanel rows={2} />;
  }

  if (error && !data) {
    return <ErrorPanel message={error} onRetry={reload} />;
  }

  if (!data) return null;

  return (
    <div className="flex flex-col gap-5 border-t border-border pt-5">
      <div>
        <h3 className="text-sm font-semibold">Recorded clinical content</h3>
        {data.records.length === 0 && data.prescriptions.length === 0 ? (
          <p className="mt-2 rounded-md border border-dashed border-border-strong bg-surface-muted p-4 text-sm text-muted-foreground">
            No consultation notes or prescriptions have been recorded for this appointment yet.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {data.records.map((record) => (
              <div key={record._id} className="rounded-md border border-border p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold">Diagnosis: {record.diagnosis}</p>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(record.createdAt)}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {record.notes}
                </p>
                {record.followUp ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Follow-up: </span>
                    {record.followUp}
                  </p>
                ) : null}
                <AttachmentDownloads attachments={record.attachments} />
              </div>
            ))}
            {data.prescriptions.map((prescription) => (
              <div key={prescription._id} className="rounded-md border border-border p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
                    <Pill className="size-3.5 text-primary-600" aria-hidden="true" />
                    Prescription
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(prescription.createdAt)}
                  </span>
                </div>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {prescription.items.map((item, index) => (
                    <li key={index} className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">{item.medicine}</span> —{" "}
                      {item.dosage} · {item.duration}
                      {item.instructions ? ` · ${item.instructions}` : ""}
                    </li>
                  ))}
                </ul>
                {prescription.advice ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Advice: </span>
                    {prescription.advice}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <form
          onSubmit={submitNote}
          noValidate
          className="flex flex-col gap-3 rounded-lg border border-border bg-surface-muted p-4"
        >
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <FilePlus2 className="size-4 text-primary-600" aria-hidden="true" />
            Add consultation note
          </h3>
          <Field label="Diagnosis" htmlFor={`note-diagnosis-${appointmentId}`} required>
            <Input
              id={`note-diagnosis-${appointmentId}`}
              value={diagnosis}
              onChange={(event) => {
                setDiagnosis(event.target.value);
                setNoteError(null);
              }}
              placeholder="e.g. Essential hypertension"
            />
          </Field>
          <Field label="Notes" htmlFor={`note-notes-${appointmentId}`} required>
            <Textarea
              id={`note-notes-${appointmentId}`}
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                setNoteError(null);
              }}
              placeholder="Findings, assessment and plan discussed with the patient."
            />
          </Field>
          <Field label="Follow-up (optional)" htmlFor={`note-followup-${appointmentId}`}>
            <Input
              id={`note-followup-${appointmentId}`}
              value={followUp}
              onChange={(event) => setFollowUp(event.target.value)}
              placeholder="e.g. Review in 4 weeks with blood pressure log"
            />
          </Field>
          <Field
            label="Attachment label (optional)"
            htmlFor={`note-attachment-label-${appointmentId}`}
          >
            <Input
              id={`note-attachment-label-${appointmentId}`}
              value={attachmentLabel}
              onChange={(event) => setAttachmentLabel(event.target.value)}
              maxLength={80}
              placeholder="e.g. ECG report"
            />
          </Field>
          <Field
            label="Attach file (optional)"
            htmlFor={`note-attachment-${appointmentId}`}
            error={attachmentError ?? undefined}
            hint="PDF, PNG, JPEG or WebP · up to 1.5 MB each · maximum 2 files. Files are stored privately and downloadable only by you, your patient and administrators."
          >
            <Input
              id={`note-attachment-${appointmentId}`}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
              onChange={onPickAttachment}
              disabled={attachments.length >= 2}
            />
          </Field>
          {attachments.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Files to attach">
              {attachments.map((item, index) => (
                <li
                  key={`${item.fileName}-${index}`}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs"
                >
                  <Paperclip className="size-3.5 shrink-0 text-primary-600" aria-hidden="true" />
                  <span className="truncate">
                    {item.label} ({item.fileName})
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachments((current) => current.filter((_, i) => i !== index))}
                    aria-label={`Remove ${item.label}`}
                    className="rounded-full p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary-600"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {noteError ? (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
              {noteError}
            </p>
          ) : null}
          <div>
            <Button type="submit" size="sm" disabled={isSavingNote}>
              {isSavingNote ? "Saving…" : "Save consultation note"}
            </Button>
          </div>
        </form>

        <form
          onSubmit={submitPrescription}
          noValidate
          className="flex flex-col gap-3 rounded-lg border border-border bg-surface-muted p-4"
        >
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Pill className="size-4 text-primary-600" aria-hidden="true" />
            Issue prescription
          </h3>

          <div className="flex flex-col gap-3">
            {items.map((item, index) => (
              <div key={index} className="rounded-md border border-border bg-surface p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Medicine {index + 1}
                  </p>
                  {items.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
                      className="inline-flex items-center gap-1 text-xs font-medium text-danger-700 underline-offset-4 hover:underline dark:text-danger-300"
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      Remove
                    </button>
                  ) : null}
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    aria-label={`Medicine ${index + 1} name`}
                    placeholder="Medicine name"
                    value={item.medicine}
                    onChange={(event) => updateItem(index, "medicine", event.target.value)}
                  />
                  <Input
                    aria-label={`Medicine ${index + 1} dosage`}
                    placeholder="Dosage, e.g. 1 tablet twice daily"
                    value={item.dosage}
                    onChange={(event) => updateItem(index, "dosage", event.target.value)}
                  />
                  <Input
                    aria-label={`Medicine ${index + 1} duration`}
                    placeholder="Duration, e.g. 14 days"
                    value={item.duration}
                    onChange={(event) => updateItem(index, "duration", event.target.value)}
                  />
                  <Input
                    aria-label={`Medicine ${index + 1} instructions`}
                    placeholder="Instructions (optional)"
                    value={item.instructions}
                    onChange={(event) => updateItem(index, "instructions", event.target.value)}
                  />
                </div>
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setItems((current) => [...current, { ...emptyItem }])}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add another medicine
          </Button>

          <Field label="Advice (optional)" htmlFor={`rx-advice-${appointmentId}`}>
            <Textarea
              id={`rx-advice-${appointmentId}`}
              value={advice}
              onChange={(event) => setAdvice(event.target.value)}
              placeholder="Lifestyle advice, tests to arrange or red-flag symptoms."
              className="min-h-20"
            />
          </Field>

          {rxError ? (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
              {rxError}
            </p>
          ) : null}

          <div>
            <Button type="submit" size="sm" disabled={isSavingRx}>
              {isSavingRx ? "Issuing…" : "Issue prescription"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
