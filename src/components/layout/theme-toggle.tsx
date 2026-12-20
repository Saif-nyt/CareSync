"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

export const THEME_STORAGE_KEY = "caresync-theme";
export type ThemeChoice = "light" | "dark";

/**
 * Inline script rendered in <head> before paint: applies the saved (or system)
 * theme to <html> so there is no light/dark flash during page load.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k='${THEME_STORAGE_KEY}';var s=localStorage.getItem(k);var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var e=document.documentElement;e.classList.toggle('dark',d);e.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

function applyTheme(theme: ThemeChoice) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

/* External theme store: the `.dark` class on <html> is the single source of truth. */
const listeners = new Set<() => void>();

function emitThemeChange() {
  for (const listener of listeners) listener();
}

function readTheme(): ThemeChoice {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function subscribeTheme(onChange: () => void): () => void {
  listeners.add(onChange);

  const media = window.matchMedia("(prefers-color-scheme: dark)");
  // Follow OS theme changes only while the user has not saved an explicit choice.
  const onSystemChange = (event: MediaQueryListEvent) => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return;
    applyTheme(event.matches ? "dark" : "light");
    emitThemeChange();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    applyTheme(event.newValue === "dark" ? "dark" : "light");
    emitThemeChange();
  };

  media.addEventListener("change", onSystemChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    media.removeEventListener("change", onSystemChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getServerTheme(): null {
  return null;
}

/**
 * Dark / light theme toggle.
 *
 * Preference order: saved localStorage choice → system `prefers-color-scheme`
 * (applied before first paint by `THEME_INIT_SCRIPT`). The choice persists
 * across pages and reloads.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useSyncExternalStore<ThemeChoice | null>(
    subscribeTheme,
    readTheme,
    getServerTheme,
  );

  function toggle() {
    const next: ThemeChoice = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable in private modes; the theme still applies for this page.
    }
    emitThemeChange();
  }

  const isDark = theme === "dark";
  const label =
    theme === null
      ? "Toggle dark or light theme"
      : isDark
        ? "Switch to light theme"
        : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-md border border-border bg-surface text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
        className,
      )}
    >
      {theme === null ? (
        <Monitor className="size-4 text-muted-foreground" aria-hidden="true" />
      ) : isDark ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}
