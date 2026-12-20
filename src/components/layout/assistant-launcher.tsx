"use client";

import { Loader2, Maximize2, MessageCircle, Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "@/lib/session";

const AssistantWorkspace = dynamic(
  () =>
    import("@/components/assistant/assistant-chat").then((module) => module.AssistantWorkspace),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex min-h-0 flex-1 items-center justify-center gap-2 p-6 text-sm text-muted-foreground"
        role="status"
      >
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Loading assistant…
      </div>
    ),
  },
);

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Routes where the launcher would be redundant or distract from a task. */
function isHiddenRoute(pathname: string): boolean {
  return (
    pathname === "/assistant" ||
    pathname.startsWith("/assistant/") ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/checkout" ||
    pathname.startsWith("/checkout/") ||
    pathname.startsWith("/payment/")
  );
}

/**
 * Floating AI Health Assistant shortcut.
 *
 * The API scopes the assistant to authenticated patients, so the launcher is
 * hidden for guests and non-patient roles. Activating it opens the existing
 * assistant workspace in an accessible popup dialog; the full `/assistant`
 * page remains available from the dialog header.
 */
export function AssistantLauncher() {
  const pathname = usePathname();
  const { user, isPending } = useAuth();
  const [open, setOpen] = useState(false);
  const [renderedPathname, setRenderedPathname] = useState(pathname);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const hidden = isPending || !user || user.role !== "USER" || isHiddenRoute(pathname);

  if (pathname !== renderedPathname) {
    setRenderedPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open || hidden) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const panel = panelRef.current;
    const launcher = launcherRef.current;
    const focusFrame = requestAnimationFrame(() => closeRef.current?.focus());

    function onKeyDown(event: KeyboardEvent) {
      // A nested confirmation dialog (delete conversation) owns keyboard input.
      if (document.querySelector('[role="alertdialog"]')) return;

      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab") return;

      const nodes = Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []);
      if (nodes.length === 0) {
        event.preventDefault();
        panel?.focus();
        return;
      }

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !panel?.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel?.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      launcher?.focus();
    };
  }, [open, hidden]);

  if (hidden) return null;

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="assistant-popup"
        aria-label="Chat with CareSync AI Health Assistant"
        title="Chat with CareSync AI Health Assistant"
        className="group fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-30 inline-flex size-14 items-center justify-center rounded-full border border-primary-700/25 bg-primary-600 text-white shadow-popover transition-[transform,background-color,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        <MessageCircle className="size-6" aria-hidden="true" />
        <Sparkles
          className="absolute right-3 top-3 size-3.5 text-accent-200 transition-transform duration-150 group-hover:scale-110 motion-reduce:transition-none"
          aria-hidden="true"
        />
        <span className="sr-only">Chat with CareSync AI Health Assistant</span>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[55] flex items-end justify-center bg-ink-950/50 backdrop-blur-[2px] sm:justify-end sm:p-3"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            ref={panelRef}
            id="assistant-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="assistant-popup-title"
            tabIndex={-1}
            className="flex h-[min(46rem,calc(100dvh-0.75rem))] max-h-[calc(100dvh-0.75rem)] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-popover outline-none sm:h-[min(44rem,calc(100dvh-1.5rem))] sm:max-h-[calc(100dvh-1.5rem)] sm:w-[min(28rem,calc(100vw-3rem))] sm:rounded-2xl sm:pb-0"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-3 py-1.5">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-600 text-white"
                  aria-hidden="true"
                >
                  <Sparkles className="size-4" />
                </span>
                <h2 id="assistant-popup-title" className="truncate text-sm font-semibold">
                  AI Health Assistant
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-0.5">
                <Link
                  href="/assistant"
                  onClick={() => setOpen(false)}
                  aria-label="Open AI Health Assistant in full page"
                  title="Open full page"
                  className="grid size-11 place-items-center rounded-md text-ink-600 transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 dark:text-ink-300"
                >
                  <Maximize2 className="size-4" aria-hidden="true" />
                </Link>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Health Assistant"
                  title="Close"
                  className="grid size-11 place-items-center rounded-md text-ink-600 transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 dark:text-ink-300"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col">
              <AssistantWorkspace embedded />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
