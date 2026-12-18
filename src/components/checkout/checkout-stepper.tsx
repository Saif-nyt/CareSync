import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

const steps = [
  { id: "review", label: "Review" },
  { id: "payment", label: "Payment" },
  { id: "confirmed", label: "Confirmed" },
] as const;

export type CheckoutStepId = (typeof steps)[number]["id"];

/** Three-step progress indicator shared by the checkout and success pages. */
export function CheckoutStepper({ current }: { current: CheckoutStepId }) {
  const currentIndex = steps.findIndex((step) => step.id === current);

  return (
    <nav aria-label="Checkout progress">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm sm:gap-x-3">
        {steps.map((step, index) => {
          const state =
            index < currentIndex ? "complete" : index === currentIndex ? "current" : "upcoming";

          return (
            <li key={step.id} className="flex items-center gap-2 sm:gap-3">
              {index > 0 ? (
                <span className="h-px w-5 bg-border-strong sm:w-8" aria-hidden="true" />
              ) : null}
              <span
                className={cn(
                  "flex items-center gap-2",
                  state === "current" && "font-semibold text-foreground",
                  state === "upcoming" && "text-muted-foreground",
                  state === "complete" && "text-primary-800 dark:text-primary-300",
                )}
                aria-current={state === "current" ? "step" : undefined}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold",
                    state === "complete" &&
                      "bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200",
                    state === "current" && "bg-primary-600 text-white shadow-sm",
                    state === "upcoming" &&
                      "border border-border-strong bg-surface text-muted-foreground",
                  )}
                  aria-hidden="true"
                >
                  {state === "complete" ? <Check className="size-3.5" strokeWidth={3} /> : index + 1}
                </span>
                <span>
                  <span className="sr-only">Step {index + 1}: </span>
                  {step.label}
                  {state === "complete" ? <span className="sr-only"> (completed)</span> : null}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
