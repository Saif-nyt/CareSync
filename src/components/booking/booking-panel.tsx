"use client";

import { CalendarDays, CheckCircle2, Clock, Loader2, Video, Building2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ApiError,
  type Appointment,
  type ConsultationMode,
  type Slot,
} from "@/lib/api";
import { bookAppointment, getDoctorSlots } from "@/lib/endpoints";
import { formatFee } from "@/lib/format";
import { cn } from "@/lib/utils";

interface BookingPanelProps {
  doctorId: string;
  doctorName: string;
  isAuthenticated: boolean;
  defaultMode?: ConsultationMode;
}

function dayKey(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const tomorrow = new Date(today.getTime() + 86_400_000);

  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(date, today)) return "Today";
  if (same(date, tomorrow)) return "Tomorrow";

  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Booking flow: pick a day, pick a slot, choose the consultation mode, review
 * and confirm.
 *
 * Availability comes from `GET /api/slots/doctor/:id`. Confirmation is a real
 * `POST /api/appointments`; a `409` means somebody else won the slot, and the
 * list is refreshed so the UI reflects that immediately.
 */
export function BookingPanel({
  doctorId,
  doctorName,
  isAuthenticated,
  defaultMode = "ONLINE",
}: BookingPanelProps) {
  const { toast } = useToast();

  const [slots, setSlots] = useState<Slot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [mode, setMode] = useState<ConsultationMode>(defaultMode);
  const [reason, setReason] = useState("");
  const [step, setStep] = useState<"select" | "review">("select");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [booked, setBooked] = useState<Appointment | null>(null);

  /**
   * Fetches availability. Deliberately does not set loading state synchronously
   * so it can be called from an effect; `refresh` wraps it for user actions.
   */
  const load = useCallback(async () => {
    try {
      const data = await getDoctorSlots(doctorId);
      const available = data.items
        .filter((slot) => slot.status === "AVAILABLE" && new Date(slot.startAt) > new Date())
        .sort((a, b) => a.startAt.localeCompare(b.startAt));
      setSlots(available);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Availability could not be loaded.");
    } finally {
      setIsLoading(false);
    }
  }, [doctorId]);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    await load();
  }, [load]);

  // Loading availability on mount is a legitimate external fetch: state is only
  // written after the request resolves, never synchronously in the effect body.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const days = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const slot of slots) {
      const key = dayKey(slot.startAt);
      map.set(key, [...(map.get(key) ?? []), slot]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [slots]);

  const activeDay = selectedDay ?? days[0]?.[0] ?? null;
  const daySlots = days.find(([key]) => key === activeDay)?.[1] ?? [];
  const selectedSlot = daySlots.find((slot) => slot._id === selectedSlotId) ?? null;

  function reset() {
    setStep("select");
    setSelectedSlotId(null);
    setReason("");
    setBooked(null);
  }

  async function confirm() {
    if (!selectedSlot) return;

    setIsSubmitting(true);
    try {
      const appointment = await bookAppointment({
        slotId: selectedSlot._id,
        mode,
        reason: reason.trim() || undefined,
      });

      setBooked(appointment);
      toast({
        tone: "success",
        title: "Appointment requested",
        description: `${doctorName} · ${timeLabel(appointment.scheduledAt)} on ${dayLabel(appointment.scheduledAt)}.`,
      });
      await refresh();
    } catch (error) {
      if (error instanceof ApiError && error.isConflict) {
        toast({
          tone: "warning",
          title: "That slot was just taken",
          description: "Availability has been refreshed — please choose another time.",
        });
        setStep("select");
        setSelectedSlotId(null);
        await refresh();
      } else if (error instanceof ApiError && error.isUnauthenticated) {
        toast({
          tone: "error",
          title: "Please sign in to book",
          description: "Your session may have expired.",
        });
      } else {
        toast({
          tone: "error",
          title: "Booking failed",
          description: error instanceof ApiError ? error.message : "Please try again.",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  /* -------------------------------------------------------------- confirmed */
  if (booked) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-lg border border-success-500/40 bg-success-50 p-4 dark:bg-success-700/10">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success-600" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-success-700 dark:text-success-100">
              Appointment requested
            </p>
            <p className="mt-1 text-sm text-success-700/90 dark:text-success-100/90">
              Awaiting confirmation from {doctorName}. You can follow the status from your dashboard.
            </p>
          </div>
        </div>

        <dl className="grid gap-2 rounded-lg bg-surface-muted p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">When</dt>
            <dd className="font-medium">
              {dayLabel(booked.scheduledAt)}, {timeLabel(booked.scheduledAt)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Mode</dt>
            <dd className="font-medium">{booked.mode === "ONLINE" ? "Online video" : "In person"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Fee</dt>
            <dd className="font-medium">{formatFee(booked.fee)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <Badge tone="warning">Pending</Badge>
            </dd>
          </div>
        </dl>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Payment is not enabled on CareSync yet, so nothing has been charged. Fees are settled directly
          with the practitioner or clinic.
        </p>

        <div className="flex flex-col gap-2">
          <Link href="/dashboard/patient" className={buttonClasses({ size: "md", className: "w-full" })}>
            Go to my appointments
          </Link>
          <Button variant="ghost" onClick={reset} className="w-full">
            Book another slot
          </Button>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------- loading */
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <div className="h-4 w-24 animate-pulse rounded bg-surface-sunken" />
        <div className="flex gap-2">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-16 w-20 animate-pulse rounded-md bg-surface-sunken" />
          ))}
        </div>
        <div className="h-10 w-full animate-pulse rounded-md bg-surface-sunken" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-danger-500/30 bg-danger-50 p-4 dark:bg-danger-700/10">
        <p className="text-sm text-danger-700 dark:text-danger-100">{loadError}</p>
        <Button variant="outline" size="sm" onClick={() => void refresh()}>
          Try again
        </Button>
      </div>
    );
  }

  if (days.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No availability right now"
        description={`${doctorName} has not published any upcoming slots. Check back later or browse other specialists.`}
        action={
          <Link href="/specialists" className={buttonClasses({ variant: "outline", size: "sm" })}>
            Browse specialists
          </Link>
        }
      />
    );
  }

  /* ------------------------------------------------------------------ review */
  if (step === "review" && selectedSlot) {
    return (
      <div className="flex flex-col gap-4">
        <h3 className="text-base font-semibold tracking-tight">Review your appointment</h3>

        <dl className="grid gap-2 rounded-lg bg-surface-muted p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Specialist</dt>
            <dd className="font-medium">{doctorName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">When</dt>
            <dd className="font-medium">
              {dayLabel(selectedSlot.startAt)}, {timeLabel(selectedSlot.startAt)} –{" "}
              {timeLabel(selectedSlot.endAt)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Mode</dt>
            <dd className="font-medium">{mode === "ONLINE" ? "Online video" : "In person"}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2">
            <dt className="text-muted-foreground">Consultation fee</dt>
            <dd className="font-semibold">{formatFee(selectedSlot.fee)}</dd>
          </div>
        </dl>

        {reason ? (
          <p className="rounded-md bg-surface-muted p-3 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Reason: </span>
            {reason}
          </p>
        ) : null}

        <p className="text-xs leading-relaxed text-muted-foreground">
          No payment is taken here. The appointment is a request until the practitioner confirms it.
        </p>

        <div className="flex flex-col gap-2">
          <Button size="lg" onClick={() => void confirm()} disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {isSubmitting ? "Requesting…" : "Confirm appointment"}
          </Button>
          <Button variant="ghost" onClick={() => setStep("select")} disabled={isSubmitting}>
            Back to availability
          </Button>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------ select */
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <CalendarDays className="size-4 text-primary-600" aria-hidden="true" />
          Choose a date
        </p>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {days.slice(0, 8).map(([key, daySlotsForDay]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSelectedDay(key);
                setSelectedSlotId(null);
              }}
              aria-pressed={activeDay === key}
              className={cn(
                "flex min-w-[5.5rem] shrink-0 flex-col items-center rounded-md border px-3 py-2 text-sm transition-colors",
                activeDay === key
                  ? "border-primary-500 bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-200"
                  : "border-border bg-surface text-foreground hover:border-primary-300",
              )}
            >
              <span className="font-medium">{dayLabel(daySlotsForDay[0].startAt)}</span>
              <span className="mt-0.5 text-xs text-muted-foreground">
                {daySlotsForDay.length} slot{daySlotsForDay.length === 1 ? "" : "s"}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <Clock className="size-4 text-primary-600" aria-hidden="true" />
          Choose a time
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {daySlots.map((slot) => (
            <button
              key={slot._id}
              type="button"
              onClick={() => setSelectedSlotId(slot._id)}
              aria-pressed={selectedSlotId === slot._id}
              className={cn(
                "rounded-md border px-2 py-2 text-sm transition-colors",
                selectedSlotId === slot._id
                  ? "border-primary-500 bg-primary-50 font-medium text-primary-800 dark:bg-primary-950 dark:text-primary-200"
                  : "border-border bg-surface hover:border-primary-300",
              )}
            >
              {timeLabel(slot.startAt)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-medium">Consultation mode</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(
            [
              { value: "ONLINE", label: "Online video", icon: Video },
              { value: "IN_PERSON", label: "In person", icon: Building2 },
            ] as const
          ).map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              aria-pressed={mode === value}
              className={cn(
                "flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm transition-colors",
                mode === value
                  ? "border-primary-500 bg-primary-50 font-medium text-primary-800 dark:bg-primary-950 dark:text-primary-200"
                  : "border-border bg-surface hover:border-primary-300",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="booking-reason" className="text-sm font-medium">
          Reason for visit <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <textarea
          id="booking-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={2}
          maxLength={500}
          placeholder="Briefly describe your symptoms or the reason for this consultation."
          className="mt-1.5 w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-[3px] focus:ring-primary-500/25"
        />
      </div>

      <div className="rounded-md bg-surface-muted p-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Fee</span>
          <span className="font-semibold">
            {selectedSlot ? formatFee(selectedSlot.fee) : "Select a time"}
          </span>
        </div>
      </div>

      {isAuthenticated ? (
        <Button
          size="lg"
          disabled={!selectedSlot}
          onClick={() => setStep("review")}
          className="w-full"
        >
          Continue
        </Button>
      ) : (
        <div className="flex flex-col gap-2">
          <Link href="/login" className={buttonClasses({ size: "lg", className: "w-full" })}>
            Sign in to book
          </Link>
          <Link
            href="/register"
            className={buttonClasses({ variant: "outline", size: "md", className: "w-full" })}
          >
            Create an account
          </Link>
        </div>
      )}
    </div>
  );
}