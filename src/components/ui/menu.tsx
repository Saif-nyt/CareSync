"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Dropdown menu.
 *
 * Radix was removed from the dependency set because its transitive
 * `@radix-ui/react-portal` version was unavailable in the registry, so this
 * primitive implements the WAI-ARIA menu pattern directly: roving focus,
 * arrow/Home/End navigation, Escape to close, click-outside dismissal and
 * focus return to the trigger.
 */

export interface MenuItem {
  key: string;
  label: string;
  icon?: LucideIcon;
  description?: string;
  href?: string;
  tone?: "default" | "danger";
  /** Visible but not yet shipped — marked with a badge and explains itself. */
  unavailable?: boolean;
  onSelect?: () => void;
  separatorBefore?: boolean;
}

export interface MenuProps {
  label: string;
  trigger: React.ReactNode;
  triggerClassName?: string;
  items: MenuItem[];
  header?: React.ReactNode;
  footer?: React.ReactNode;
  align?: "start" | "end";
  className?: string;
}

const FOCUSABLE_ITEM = '[role="menuitem"]';

export function Menu({
  label,
  trigger,
  triggerClassName,
  items,
  header,
  footer,
  align = "end",
  className,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  // Dismiss on outside pointer press.
  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [open]);

  // Move focus into the menu when it opens.
  useEffect(() => {
    if (!open) return;
    const first = menuRef.current?.querySelector<HTMLElement>(FOCUSABLE_ITEM);
    first?.focus();
  }, [open]);

  const focusItemAt = useCallback((index: number) => {
    const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_ITEM) ?? []);
    if (nodes.length === 0) return;
    const wrapped = ((index % nodes.length) + nodes.length) % nodes.length;
    nodes[wrapped]?.focus();
  }, []);

  const currentIndex = useCallback(() => {
    const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_ITEM) ?? []);
    return nodes.indexOf(document.activeElement as HTMLElement);
  }, []);

  function onContainerKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    switch (event.key) {
      case "Escape":
        event.preventDefault();
        close(true);
        break;
      case "ArrowDown":
        event.preventDefault();
        focusItemAt(currentIndex() + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        focusItemAt(currentIndex() - 1);
        break;
      case "Home":
        event.preventDefault();
        focusItemAt(0);
        break;
      case "End":
        event.preventDefault();
        focusItemAt(-1);
        break;
      case "Tab":
        close();
        break;
      default:
        break;
    }
  }

  return (
    <div ref={containerRef} className={cn("relative", className)} onKeyDown={onContainerKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={triggerClassName}
      >
        {trigger}
      </button>

      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          className={cn(
            "absolute z-50 mt-2 max-h-[min(70dvh,calc(100dvh-5.5rem))] w-60 max-w-[calc(100vw-1rem)] origin-top sm:w-64 overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface p-1.5 shadow-popover animate-scale-in",
            align === "end" ? "right-0" : "left-0",
          )}
        >
          {header ? <div className="border-b border-border px-3 pb-3 pt-2">{header}</div> : null}

          <div className="py-1">
            {items.map((item) => {
              const Icon = item.icon;
              const classes = cn(
                "flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors",
                item.tone === "danger"
                  ? "text-danger-700 hover:bg-danger-50 dark:text-danger-400 dark:hover:bg-danger-700/15"
                  : "text-foreground hover:bg-surface-muted",
                item.unavailable && "text-muted-foreground",
              );

              const content = (
                <>
                  {Icon ? (
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        item.tone === "danger" ? "text-danger-600 dark:text-danger-400" : "text-ink-500",
                      )}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item.label}</span>
                    {item.description ? (
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {item.description}
                      </span>
                    ) : null}
                  </span>
                  {item.unavailable ? (
                    <span className="shrink-0 rounded-full bg-ink-100 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wide text-ink-600 dark:bg-ink-800 dark:text-ink-300">
                      Soon
                    </span>
                  ) : null}
                </>
              );

              return (
                <div key={item.key} role="none">
                  {item.separatorBefore ? <div className="my-1 h-px bg-border" role="none" /> : null}
                  {item.href ? (
                    <Link
                      href={item.href}
                      role="menuitem"
                      aria-disabled={item.unavailable || undefined}
                      tabIndex={-1}
                      className={classes}
                      onClick={() => {
                        item.onSelect?.();
                        setOpen(false);
                      }}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      aria-disabled={item.unavailable || undefined}
                      tabIndex={-1}
                      className={classes}
                      onClick={() => {
                        item.onSelect?.();
                        setOpen(false);
                      }}
                    >
                      {content}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {footer ? <div className="border-t border-border px-3 pb-2 pt-3">{footer}</div> : null}
        </div>
      ) : null}
    </div>
  );
}
