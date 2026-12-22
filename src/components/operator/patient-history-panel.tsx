"use client";

import { Activity, FileHeart, Lock, ShieldCheck, Stethoscope } from "lucide-react";

import { ErrorPanel, LoadingPanel } from "@/components/dashboard/panel-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, type DoctorPatientHistory } from "@/lib/api";
import { getPatientMedicalHistory } from "@/lib/endpoints";
import { formatDateTime } from "@/lib/format";
import type { Tone } from "@/lib/roles";
import { useAsyncData } from "@/lib/use-async-data";

type HistoryResult =
  | { kind: "ok"; history: DoctorPatientHistory }
  | { kind: "denied"; message: string };

const severityTone: Record<string, Tone> = {
  MILD: "success",
  MODERATE: "warning",
  SEVERE: "danger",
};

const severityLabel: Record<string, string> = {
  MILD: "Mild",
  MODERATE: "Moderate",
  SEVERE: "Severe",
};

function HistoryList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return <span className="text-muted-foreground">None recorded</span>;
  }
  return <span className="font-medium">{items.join(", ")}</span>;
}

/**
 * Doctor-only panel showing the patient's shared medical profile and symptom
 * log for an appointment in the practitioner's queue. The API decides access
 * from the appointment relationship and the signed-in session, so this panel
 * only renders what the server authorises and surfaces denial explicitly.
 */
export function PatientHistoryPanel({ patientId }: { patientId: string }) {
  const { data, error, isLoading, reload } = useAsyncData<HistoryResult>(async () => {
    try {
      const history = await getPatientMedicalHistory(patientId);
      return { kind: "ok", history };
    } catch (cause) {
      if (cause instanceof ApiError && (cause.status === 401 || cause.status === 403)) {
        return {
          kind: "denied",
          message:
            cause.message ||
            "You do not have permission to view this patient's medical history.",
        };
      }
      throw cause;
    }
  }, `patient-history:${patientId}`);

  return (
    <section
      aria-label="Patient medical history"
      className="flex flex-col gap-4 border-t border-border pt-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <FileHeart className="size-4 text-primary-600" aria-hidden="true" />
            Patient medical history
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Shared medical profile and symptom log. Access is limited to treating practitioners
            and recorded in the audit log.
          </p>
        </div>
        <Badge tone="info">
          <ShieldCheck className="mr-1 size-3.5" aria-hidden="true" />
          Treating practitioner
        </Badge>
      </div>

      {isLoading && !data ? (
        <LoadingPanel rows={2} />
      ) : data?.kind === "denied" ? (
        <div
          role="alert"
          className="rounded-lg border border-warning-500/30 bg-warning-50 p-4 dark:bg-warning-700/10"
        >
          <div className="flex items-start gap-3">
            <Lock
              className="mt-0.5 size-4 shrink-0 text-warning-700 dark:text-warning-300"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold">Access denied</p>
              <p className="mt-1 text-sm text-muted-foreground">{data.message}</p>
            </div>
          </div>
        </div>
      ) : error ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : data?.kind === "ok" ? (
        <HistoryContent history={data.history} onRetry={reload} />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">Medical history could not be loaded.</p>
          <Button variant="outline" size="sm" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
    </section>
  );
}

function HistoryContent({
  history,
  onRetry,
}: {
  history: DoctorPatientHistory;
  onRetry: () => void;
}) {
  const { profile, symptoms } = history;

  if (!profile && symptoms.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border-strong bg-surface-muted p-4">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Activity className="size-4 text-muted-foreground" aria-hidden="true" />
          Nothing shared yet
        </p>
        <p className="mt-1.5 text-sm text-muted-foreground">
          This patient has not added a medical profile or symptom log. Ask them to complete it from
          their medical records page before the consultation.
        </p>
        <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
          Refresh history
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border border-border bg-surface-muted p-4">
        <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          <Stethoscope className="size-3.5" aria-hidden="true" />
          Medical profile
        </h4>
        {profile ? (
          <>
            <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Blood group</dt>
                <dd className="mt-0.5 font-medium">{profile.bloodGroup || "Not recorded"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Last updated</dt>
                <dd className="mt-0.5 font-medium">{formatDateTime(profile.updatedAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Allergies</dt>
                <dd className="mt-0.5 break-words">
                  <HistoryList items={profile.allergies} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Conditions</dt>
                <dd className="mt-0.5 break-words">
                  <HistoryList items={profile.conditions} />
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Medications</dt>
                <dd className="mt-0.5 break-words">
                  <HistoryList items={profile.medications} />
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            The patient has not completed a medical profile yet.
          </p>
        )}
      </div>

      <div>
        <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          <Activity className="size-3.5" aria-hidden="true" />
          Symptom log ({symptoms.length})
        </h4>
        {symptoms.length === 0 ? (
          <p className="mt-2 rounded-md border border-dashed border-border-strong bg-surface-muted p-3 text-sm text-muted-foreground">
            No symptom entries have been logged by this patient.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {symptoms.map((entry) => (
              <li key={entry._id} className="rounded-md border border-border bg-surface p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 break-words text-sm font-medium">{entry.symptoms}</p>
                  <Badge tone={severityTone[entry.severity] ?? "neutral"}>
                    {severityLabel[entry.severity] ?? entry.severity}
                  </Badge>
                </div>
                {entry.notes ? (
                  <p className="mt-1.5 break-words text-sm text-muted-foreground">{entry.notes}</p>
                ) : null}
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Recorded {formatDateTime(entry.recordedAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
