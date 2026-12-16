import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-700 dark:text-primary-400">
        Error 404
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">This page does not exist</h1>
      <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
        The link may be outdated, or the page may not have been built yet. Everything below is available
        right now.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/" className={buttonClasses({ size: "lg" })}>
          Back to home
        </Link>
        <Link href="/specialists" className={buttonClasses({ variant: "outline", size: "lg" })}>
          Find a specialist
        </Link>
      </div>
    </Container>
  );
}
