"use client";

import {
  CalendarDays,
  History,
  Loader2,
  PenLine,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ErrorPanel } from "@/components/dashboard/panel-states";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ApiError,
  type AssistantConversation,
  type AssistantMessage,
  type RecommendedSpecialist,
} from "@/lib/api";
import { formatFee } from "@/lib/format";
import {
  deleteAssistantConversation,
  getAssistantConversation,
  listAssistantConversations,
  sendAssistantMessage,
} from "@/lib/endpoints";
import { describeError } from "@/lib/use-async-data";
import { cn } from "@/lib/utils";

const MAX_MESSAGE_LENGTH = 2000;

const SUGGESTIONS = [
  "Explain what a cardiologist does",
  "What does a blood pressure reading mean?",
  "How can I improve my sleep?",
  "Tips for preventing seasonal flu",
];

interface PendingError {
  message: string;
  code?: string;
  retryable: boolean;
}

interface PendingMessage {
  text: string;
  conversationId?: string;
  error?: PendingError;
}

function toPendingError(cause: unknown): PendingError {
  if (cause instanceof ApiError) {
    const payload = cause.details as { errors?: { code?: unknown } } | null | undefined;
    const code = typeof payload?.errors?.code === "string" ? payload.errors.code : undefined;
    const nonRetryable =
      code === "SAFETY_BLOCKED" ||
      code === "AI_NOT_CONFIGURED" ||
      [400, 401, 403, 404].includes(cause.status);
    return { message: cause.message, code, retryable: !nonRetryable };
  }

  return { message: describeError(cause), retryable: true };
}

function formatConversationDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(date);
  } catch {
    return date.toDateString();
  }
}

/** Renders a safe subset of inline markdown (**bold** and `code`) as React nodes. */
function renderInline(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

  return tokens.map((token, index) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={index} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    }

    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={index}
          className="rounded bg-surface-sunken px-1 py-0.5 font-mono text-[0.85em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    return token;
  });
}

type TextBlock =
  | { type: "paragraph"; lines: string[]; heading?: boolean }
  | { type: "unordered"; items: string[] }
  | { type: "ordered"; items: string[] };

/** Minimal, XSS-safe renderer for assistant replies (paragraphs and lists). */
function FormattedText({ text }: { text: string }) {
  const blocks: TextBlock[] = [];
  let current: TextBlock | null = null;

  for (const rawLine of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = rawLine.trim();

    if (!line) {
      current = null;
      continue;
    }

    const bullet = line.match(/^(?:[-*•])\s+(.*)$/);
    if (bullet) {
      if (!current || current.type !== "unordered") {
        current = { type: "unordered", items: [] };
        blocks.push(current);
      }
      current.items.push(bullet[1] ?? "");
      continue;
    }

    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (numbered) {
      if (!current || current.type !== "ordered") {
        current = { type: "ordered", items: [] };
        blocks.push(current);
      }
      current.items.push(numbered[1] ?? "");
      continue;
    }

    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (heading) {
      blocks.push({ type: "paragraph", lines: [heading[1] ?? ""], heading: true });
      current = null;
      continue;
    }

    if (!current || current.type !== "paragraph") {
      current = { type: "paragraph", lines: [] };
      blocks.push(current);
    }
    current.lines.push(line);
  }

  return (
    <div className="flex flex-col gap-2.5 text-sm leading-relaxed">
      {blocks.map((block, blockIndex) => {
        if (block.type === "unordered") {
          return (
            <ul key={blockIndex} className="list-disc space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === "ordered") {
          return (
            <ol key={blockIndex} className="list-decimal space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }

        return (
          <p key={blockIndex} className={cn(block.heading && "font-semibold")}>
            {block.lines.map((line, lineIndex) => (
              <span key={lineIndex}>
                {lineIndex > 0 ? " " : null}
                {renderInline(line)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function AssistantIcon({ emergency = false }: { emergency?: boolean }) {
  return (
    <span
      className={cn(
        "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full",
        emergency
          ? "bg-danger-50 text-danger-600 dark:bg-danger-700/25 dark:text-danger-200"
          : "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300",
      )}
      aria-hidden="true"
    >
      {emergency ? <TriangleAlert className="size-4" /> : <Sparkles className="size-4" />}
    </span>
  );
}

function formatSlotLabel(iso: string): string {
  try {
    const date = new Date(iso);
    const day = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" }).format(date);
    const time = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
    return `${day}, ${time}`;
  } catch {
    return iso;
  }
}

/**
 * Real CareSync specialists matched to the department the assistant named.
 * Every field (fee, rating, slots) comes from the API catalogue — nothing here
 * is generated by the model. Only rendered for non-emergency replies.
 */
function SpecialistRecommendationCards({ items }: { items: RecommendedSpecialist[] }) {
  return (
    <section aria-label="Recommended CareSync specialists" className="mt-3">
      <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        <CalendarDays className="size-3.5 text-primary-600" aria-hidden="true" />
        Verified specialists you can book
      </p>
      <ul className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {items.map((doctor) => (
          <li
            key={doctor.id}
            className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3.5 text-left shadow-card"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{doctor.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {doctor.specialty}
                  {doctor.isDemoProfile ? " · DEMO PROFILE" : ""}
                </p>
              </div>
              {doctor.ratingCount > 0 ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-foreground">
                  <Star className="size-3.5 fill-warning-500 text-warning-500" aria-hidden="true" />
                  {doctor.ratingAvg.toFixed(1)}
                  <span className="font-normal text-muted-foreground">({doctor.ratingCount})</span>
                </span>
              ) : (
                <span className="shrink-0 text-[0.6875rem] text-muted-foreground">No ratings yet</span>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              Consultation fee{" "}
              <span className="font-semibold text-foreground">
                {formatFee(doctor.consultationFee)}
              </span>
            </p>

            <div>
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Next available slots
              </p>
              {doctor.nextSlots.length > 0 ? (
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {doctor.nextSlots.map((slot) => (
                    <li
                      key={slot.id}
                      className="rounded-full bg-surface-muted px-2.5 py-1 text-[0.6875rem] font-medium text-foreground"
                    >
                      {formatSlotLabel(slot.startAt)} · {slot.mode === "ONLINE" ? "Online" : "In person"}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">
                  No open slots right now — check the profile for new availability.
                </p>
              )}
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
              <Link
                href={`/specialists/${doctor.id}`}
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                View profile
              </Link>
              <Link
                href={`/specialists/${doctor.id}#booking`}
                className={buttonClasses({ size: "sm" })}
              >
                Book appointment
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MessageBubble({ message }: { message: AssistantMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-primary-600 px-4 py-2.5 text-sm leading-relaxed text-white">
          {message.content}
        </div>
      </div>
    );
  }

  const emergency = message.emergency || message.kind === "emergency";

  return (
    <div className="flex items-start gap-3">
      <AssistantIcon emergency={emergency} />
      <div className="min-w-0 max-w-[88%]">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {emergency ? "Urgent guidance" : "CareSync Assistant"}
          </span>
          {emergency ? <Badge tone="danger">Emergency</Badge> : null}
        </div>
        <div
          className={cn(
            "rounded-2xl rounded-tl-md border px-4 py-3",
            emergency
              ? "border-danger-500/40 bg-danger-50 text-danger-700 dark:bg-danger-700/15 dark:text-danger-50"
              : "border-border bg-surface-muted text-foreground",
          )}
        >
          <FormattedText text={message.content} />
        </div>
        {!emergency && message.recommendations && message.recommendations.length > 0 ? (
          <SpecialistRecommendationCards items={message.recommendations} />
        ) : null}
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex items-start gap-3" role="status" aria-live="polite">
      <AssistantIcon />
      <div className="rounded-2xl rounded-tl-md border border-border bg-surface-muted px-4 py-3.5">
        <span className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-1.5 animate-bounce rounded-full bg-ink-400 [animation-delay:-0.3s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-ink-400 [animation-delay:-0.15s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-ink-400" />
        </span>
        <span className="sr-only">CareSync Assistant is thinking…</span>
      </div>
    </div>
  );
}

function PendingBubble({
  pending,
  isSending,
  onRetry,
  onEdit,
}: {
  pending: PendingMessage;
  isSending: boolean;
  onRetry: () => void;
  onEdit: () => void;
}) {
  const error = pending.error;
  const safetyBlocked = error?.code === "SAFETY_BLOCKED";

  return (
    <div className="flex flex-col items-end gap-2.5">
      {error ? (
        <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-danger-600 dark:text-danger-300">
          Not sent
        </span>
      ) : null}
      <div
        data-message-state={error ? "not-sent" : "sending"}
        className={cn(
          "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md px-4 py-2.5 text-sm leading-relaxed",
          error
            ? "border border-danger-500/45 bg-surface text-ink-700 dark:bg-surface-muted dark:text-ink-100"
            : "bg-primary-600 text-white",
        )}
      >
        {pending.text}
      </div>

      {error ? (
        <div
          role="alert"
          className={cn(
            "w-full max-w-[92%] rounded-xl border p-3.5 text-left",
            safetyBlocked
              ? "border-warning-500/40 bg-warning-50 dark:bg-warning-700/10"
              : "border-danger-500/35 bg-danger-50 dark:bg-danger-700/10",
          )}
        >
          <div className="flex items-start gap-2.5">
            <TriangleAlert
              className={cn(
                "mt-0.5 size-4 shrink-0",
                safetyBlocked
                  ? "text-warning-700 dark:text-warning-200"
                  : "text-danger-600 dark:text-danger-300",
              )}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm leading-relaxed",
                  safetyBlocked
                    ? "text-warning-700 dark:text-warning-100"
                    : "text-danger-700 dark:text-danger-100",
                )}
              >
                {error.message}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {error.retryable ? (
                  <Button variant="outline" size="sm" onClick={onRetry} disabled={isSending}>
                    {isSending ? "Retrying…" : "Try again"}
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={onEdit} disabled={isSending}>
                    <PenLine className="size-3.5" aria-hidden="true" />
                    Edit message
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Welcome({
  onSuggestion,
  disabled,
}: {
  onSuggestion: (prompt: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex min-h-full w-full shrink-0 flex-col items-center justify-center gap-5 px-2 py-6 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
        <Sparkles className="size-6" aria-hidden="true" />
      </span>
      <div className="max-w-lg">
        <h2 className="text-lg font-semibold tracking-tight">
          Hello, I&apos;m CareSync&apos;s AI Health Assistant
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          I can explain health topics in plain language, help you understand medical terms, and
          suggest which kind of specialist to see. I can&apos;t diagnose conditions, prescribe
          medicines, or replace a doctor.
        </p>
      </div>
      <div className="w-full max-w-xl">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Try asking about
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={disabled}
              onClick={() => onSuggestion(suggestion)}
              className="inline-flex min-h-11 items-center rounded-full border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-700 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:pointer-events-none disabled:opacity-55 xl:min-h-0 dark:text-ink-200 dark:hover:bg-primary-950 dark:hover:text-primary-200"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function HistoryList({
  conversations,
  activeId,
  isLoading,
  isSending,
  onSelect,
  onNew,
  onRequestDelete,
}: {
  conversations: AssistantConversation[];
  activeId: string | null;
  isLoading: boolean;
  isSending: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRequestDelete: (conversation: AssistantConversation) => void;
}) {
  return (
    <div className="flex flex-col gap-3 p-3.5">
      <button
        type="button"
        onClick={onNew}
        disabled={isSending}
        className={cn(buttonClasses({ variant: "outline", size: "sm" }), "min-h-11 w-full justify-start")}
      >
        <Plus className="size-4" aria-hidden="true" />
        New conversation
      </button>

      <div>
        <p className="px-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Recent conversations
        </p>

        {isLoading ? (
          <div className="mt-2 flex flex-col gap-2" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-md" />
            ))}
            <span className="sr-only" role="status">
              Loading conversations…
            </span>
          </div>
        ) : conversations.length === 0 ? (
          <p className="mt-2 px-1 text-xs leading-relaxed text-muted-foreground">
            Your conversations will be saved here so you can pick them up later.
          </p>
        ) : (
          <nav aria-label="Conversation history" className="mt-2">
            <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto md:max-h-[430px]">
              {conversations.map((conversation) => {
                const active = conversation.id === activeId;

                return (
                  <li key={conversation.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSelect(conversation.id)}
                      disabled={isSending}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "min-w-0 flex-1 rounded-md px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-60",
                        active
                          ? "bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-200"
                          : "text-ink-700 hover:bg-surface hover:text-foreground dark:text-ink-300",
                      )}
                    >
                      <span className="block truncate text-xs font-medium">{conversation.title}</span>
                      <span className="mt-0.5 block text-[0.6875rem] text-muted-foreground">
                        {formatConversationDate(conversation.updatedAt)} ·{" "}
                        {conversation.messageCount} {conversation.messageCount === 1 ? "message" : "messages"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(conversation)}
                      disabled={isSending}
                      aria-label={`Delete conversation: ${conversation.title}`}
                      title="Delete conversation"
                      className="grid size-11 shrink-0 place-items-center rounded-md text-ink-400 transition-colors hover:bg-danger-50 hover:text-danger-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger-600 disabled:opacity-50 md:size-8 dark:hover:bg-danger-700/20"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>
    </div>
  );
}

function ChatSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-hidden="true">
      <div className="flex justify-end">
        <Skeleton className="h-11 w-2/3 max-w-sm rounded-2xl" />
      </div>
      <div className="flex items-start gap-3">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <Skeleton className="h-28 w-3/4 max-w-md rounded-2xl" />
      </div>
      <div className="flex justify-end">
        <Skeleton className="h-11 w-1/2 max-w-xs rounded-2xl" />
      </div>
      <div className="flex items-start gap-3">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <Skeleton className="h-20 w-2/3 max-w-sm rounded-2xl" />
      </div>
    </div>
  );
}

export function AssistantChat() {
  return (
    <DashboardShell
      workspace="patient"
      title="AI Health Assistant"
      description="Ask general health questions and get plain-language guidance. The assistant cannot diagnose conditions, prescribe medicines, or replace a qualified clinician."
      fillViewport
    >
      <AssistantWorkspace />
    </DashboardShell>
  );
}

export function AssistantWorkspace({ embedded = false }: { embedded?: boolean }) {
  const { toast } = useToast();

  const [conversations, setConversations] = useState<AssistantConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState<string | null>(null);
  const [isConversationLoading, setIsConversationLoading] = useState(false);
  const [conversationError, setConversationError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [isSending, setIsSending] = useState(false);
  const [pending, setPending] = useState<PendingMessage | null>(null);
  const [input, setInput] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AssistantConversation | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const loadSequence = useRef(0);

  /* Initial load: conversation list + latest conversation's messages. */
  useEffect(() => {
    let active = true;
    const sequence = ++loadSequence.current;

    void (async () => {
      try {
        const list = await listAssistantConversations();
        if (!active || sequence !== loadSequence.current) return;

        setConversations(list.items);
        setInitialError(null);

        const latest = list.items[0];
        if (!latest) {
          setActiveId(null);
          setMessages([]);
          return;
        }

        setActiveId(latest.id);
        try {
          const detail = await getAssistantConversation(latest.id);
          if (!active || sequence !== loadSequence.current) return;
          setConversations((current) =>
            current.map((item) =>
              item.id === detail.conversation.id ? detail.conversation : item,
            ),
          );
          setMessages(detail.messages);
        } catch (cause) {
          if (!active || sequence !== loadSequence.current) return;
          setConversationError(describeError(cause));
        }
      } catch (cause) {
        if (!active || sequence !== loadSequence.current) return;
        setInitialError(describeError(cause));
      } finally {
        if (active && sequence === loadSequence.current) setIsInitialLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [reloadNonce]);

  /* Auto-grow the textarea. */
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  /* Keep the newest message in view; start a new/empty conversation at the welcome prompt. */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const showWelcome = messages.length === 0 && !pending && !isSending && !isConversationLoading;
    el.scrollTo({
      top: showWelcome ? 0 : el.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [messages.length, pending, isSending, isConversationLoading]);

  async function selectConversation(id: string, force = false) {
    if (isSending) return;
    if (!force && id === activeId) {
      setHistoryOpen(false);
      return;
    }

    const sequence = ++loadSequence.current;
    setActiveId(id);
    setMessages([]);
    setPending(null);
    setConversationError(null);
    setIsConversationLoading(true);
    setHistoryOpen(false);

    try {
      const detail = await getAssistantConversation(id);
      if (sequence !== loadSequence.current) return;

      setConversations((current) =>
        current.map((item) =>
          item.id === detail.conversation.id ? detail.conversation : item,
        ),
      );
      setMessages(detail.messages);
    } catch (cause) {
      if (sequence !== loadSequence.current) return;
      setConversationError(describeError(cause));
    } finally {
      if (sequence === loadSequence.current) setIsConversationLoading(false);
    }
  }

  function startNewConversation() {
    if (isSending) return;
    loadSequence.current += 1;
    setActiveId(null);
    setMessages([]);
    setPending(null);
    setConversationError(null);
    setIsConversationLoading(false);
    setHistoryOpen(false);
    setInput("");
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function retryInitialLoad() {
    setIsInitialLoading(true);
    setInitialError(null);
    setConversationError(null);
    setReloadNonce((value) => value + 1);
  }

  async function submitMessage(raw: string) {
    const text = raw.trim();
    if (!text || isSending) return;

    const conversationId = activeId ?? undefined;
    setPending({ text, conversationId });
    setInput((current) => (current.trim() === text ? "" : current));
    setIsSending(true);
    setConversationError(null);
    setHistoryOpen(false);

    try {
      const result = await sendAssistantMessage({
        message: text,
        ...(conversationId ? { conversationId } : {}),
      });

      setMessages((current) => (conversationId ? [...current, ...result.messages] : [...result.messages]));
      setActiveId(result.conversation.id);
      setConversations((current) => [
        result.conversation,
        ...current.filter((item) => item.id !== result.conversation.id),
      ]);
      setPending(null);
    } catch (cause) {
      const error = toPendingError(cause);
      setPending((current) => (current ? { ...current, error } : current));
    } finally {
      setIsSending(false);
    }
  }

  function editPending() {
    if (!pending) return;
    setInput(pending.text);
    setPending(null);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitMessage(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!isSending) void submitMessage(input);
  }

  async function confirmDelete() {
    if (!deleteTarget || isDeleting) return;
    const target = deleteTarget;
    setIsDeleting(true);

    try {
      await deleteAssistantConversation(target.id);
      setConversations((current) => current.filter((item) => item.id !== target.id));

      if (activeId === target.id) {
        loadSequence.current += 1;
        setActiveId(null);
        setMessages([]);
        setPending(null);
        setConversationError(null);
        setIsConversationLoading(false);
      }

      toast({
        tone: "success",
        title: "Conversation deleted",
        description: "The conversation and its messages have been removed.",
      });
      setDeleteTarget(null);
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not delete conversation",
        description: describeError(cause),
      });
    } finally {
      setIsDeleting(false);
    }
  }

  const activeConversation = conversations.find((item) => item.id === activeId) ?? null;
  const showWelcome =
    !isConversationLoading &&
    !conversationError &&
    messages.length === 0 &&
    !pending;

  const historyProps = {
    conversations,
    activeId,
    isLoading: isInitialLoading,
    isSending,
    onSelect: (id: string) => void selectConversation(id),
    onNew: startNewConversation,
    onRequestDelete: (conversation: AssistantConversation) => setDeleteTarget(conversation),
  };

  const logHeight = "min-h-0 flex-1";
  const logPadding = embedded ? "px-4 py-3 sm:px-5" : "px-4 py-5 sm:px-6";
  const logHiddenClass = historyOpen ? (embedded ? "hidden" : "hidden md:flex") : undefined;

  return (
    <>
      <Card
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden",
          embedded && "rounded-none border-0 shadow-none transition-none",
        )}
      >
        <div className={cn("flex min-h-0 flex-1 flex-col", !embedded && "md:flex-row")}>
          <aside
            className={cn(
              "hidden w-64 min-h-0 shrink-0 overflow-y-auto overscroll-contain border-r border-border bg-surface-muted",
              !embedded && "md:block",
            )}
          >
            <HistoryList {...historyProps} />
          </aside>

          <section
            className="flex min-h-0 min-w-0 flex-1 flex-col"
            aria-label="Chat"
          >
            <div className="flex shrink-0 flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-600 text-white"
                  aria-hidden="true"
                >
                  <Sparkles className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {activeConversation?.title ?? "New conversation"}
                  </p>
                  <p className="truncate text-[0.6875rem] text-muted-foreground">
                    CareSync AI Health Assistant
                  </p>
                </div>
              </div>

              <div
                className={cn(
                  "grid shrink-0 grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-1.5",
                  !embedded && "md:hidden",
                )}
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="h-11 sm:border-transparent sm:bg-transparent sm:shadow-none sm:hover:bg-surface-muted"
                  onClick={startNewConversation}
                  disabled={isSending}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  New
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-11 sm:border-transparent sm:bg-transparent sm:shadow-none sm:hover:bg-surface-muted"
                  onClick={() => setHistoryOpen((value) => !value)}
                  aria-expanded={historyOpen}
                  aria-controls="assistant-mobile-history"
                >
                  <History className="size-4" aria-hidden="true" />
                  History
                </Button>
              </div>
            </div>

            {historyOpen ? (
              <div
                id="assistant-mobile-history"
                className={cn(
                  "min-h-0 flex-1 overflow-y-auto overscroll-contain border-b border-border bg-surface-muted",
                  !embedded && "md:hidden",
                )}
              >
                <HistoryList {...historyProps} />
              </div>
            ) : null}

            <div className="flex shrink-0 items-start gap-2.5 border-b border-warning-500/25 bg-warning-50 px-4 py-3 text-xs leading-relaxed text-warning-700 dark:bg-warning-700/10 dark:text-warning-100 sm:px-6">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                <strong className="font-semibold">General health information only.</strong> The
                assistant is not a doctor and cannot diagnose or prescribe. For a medical emergency
                in Bangladesh, call <strong className="font-semibold">999</strong> (ambulance) or{" "}
                <strong className="font-semibold">16263</strong> (national health line).
              </p>
            </div>

            {isInitialLoading ? (
              <div
                className={cn(logHeight, logPadding, "overflow-hidden", logHiddenClass)}
                role="status"
                aria-live="polite"
              >
                <ChatSkeleton />
                <span className="sr-only">Loading your conversations…</span>
              </div>
            ) : initialError && conversations.length === 0 ? (
              <div className={cn(logHeight, logPadding, "flex items-center", logHiddenClass)}>
                <ErrorPanel className="w-full" message={initialError} onRetry={retryInitialLoad} />
              </div>
            ) : (
              <div
                ref={scrollRef}
                role="log"
                aria-live="polite"
                aria-relevant="additions text"
                aria-busy={isSending}
                aria-label="Conversation messages"
                className={cn(
                  logHeight,
                  logPadding,
                  "flex flex-col gap-5 overflow-y-auto overscroll-contain",
                  logHiddenClass,
                )}
              >
                {isConversationLoading ? (
                  <ChatSkeleton />
                ) : conversationError ? (
                  <ErrorPanel
                    className="w-full"
                    message={conversationError}
                    onRetry={() => {
                      if (activeId) void selectConversation(activeId, true);
                    }}
                  />
                ) : showWelcome ? (
                  <Welcome
                    disabled={isSending}
                    onSuggestion={(prompt) => void submitMessage(prompt)}
                  />
                ) : (
                  <>
                    {messages.map((message) => (
                      <MessageBubble key={message.id} message={message} />
                    ))}
                    {pending ? (
                      <PendingBubble
                        pending={pending}
                        isSending={isSending}
                        onRetry={() => void submitMessage(pending.text)}
                        onEdit={editPending}
                      />
                    ) : null}
                    {isSending ? <TypingBubble /> : null}
                  </>
                )}
              </div>
            )}

            {!isInitialLoading && !(initialError && conversations.length === 0) ? (
              <form
                onSubmit={handleSubmit}
                className={cn(
                  "shrink-0 border-t border-border bg-surface",
                  embedded ? "p-3" : "p-3 sm:p-4",
                )}
              >
                <div className="flex items-end gap-2 rounded-xl border border-border-strong bg-surface p-2 transition-[border-color,box-shadow] focus-within:border-primary-500 focus-within:ring-[3px] focus-within:ring-primary-500/20">
                  <label htmlFor="assistant-message-input" className="sr-only">
                    Message to the AI Health Assistant
                  </label>
                  <textarea
                    id="assistant-message-input"
                    ref={textareaRef}
                    rows={1}
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={handleKeyDown}
                    maxLength={MAX_MESSAGE_LENGTH}
                    placeholder="Ask a health question…"
                    className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-2 py-1.5 text-base xl:min-h-10 leading-relaxed text-foreground outline-none placeholder:text-ink-400 disabled:cursor-not-allowed disabled:opacity-60 xl:text-sm"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!input.trim() || isSending}
                    aria-label={isSending ? "Sending message" : "Send message"}
                    className="shrink-0 rounded-lg"
                  >
                    {isSending ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-[0.6875rem] text-muted-foreground [@media(max-height:30rem)]:hidden">
                  <span>Press Enter to send · Shift + Enter for a new line</span>
                  {input.length > 1600 ? (
                    <span
                      className={cn(
                        input.length === MAX_MESSAGE_LENGTH &&
                          "font-semibold text-danger-600 dark:text-danger-300",
                      )}
                    >
                      {input.length}/{MAX_MESSAGE_LENGTH}
                    </span>
                  ) : null}
                </div>
              </form>
            ) : null}
          </section>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this conversation?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” and all of its messages will be permanently removed from your assistant history.`
            : undefined
        }
        confirmLabel="Delete conversation"
        tone="danger"
        isConfirming={isDeleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
      />
    </>
  );
}
