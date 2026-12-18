import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";

/** Static shell shown while payment result pages resolve search params. */
export function PaymentPageFallback() {
  return (
    <Container className="py-12 sm:py-16">
      <div
        className="mx-auto flex max-w-xl flex-col items-center gap-4"
        aria-busy="true"
        aria-label="Loading payment status"
      >
        <Skeleton className="size-16 rounded-full" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-10 w-80 max-w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </Container>
  );
}
