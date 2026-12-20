"use client";

import { MessageCircle, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/lib/session";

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
 * Floating shortcut to the AI Health Assistant.
 *
 * The assignment and the API scope the assistant to authenticated patients,
 * so the launcher is hidden for guests and non-patient roles. It links to the
 * existing `/assistant` workspace rather than bypassing its safety disclaimer,
 * conversation history, or server-side authorization.
 */
export function AssistantLauncher() {
  const pathname = usePathname();
  const { user, isPending } = useAuth();

  if (isPending || !user || user.role !== "USER" || isHiddenRoute(pathname)) {
    return null;
  }

  return (
    <Link
      href="/assistant"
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
    </Link>
  );
}
