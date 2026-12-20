import { Suspense } from "react";

import { Container } from "@/components/ui/container";
import { Logo } from "@/components/common/logo";
import { NavLinks } from "@/components/layout/nav-links";
import { MobileNav } from "@/components/layout/mobile-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";

/**
 * Global site header.
 *
 * A server component that composes the client-side, auth-aware pieces
 * (`NavLinks`, `UserMenu`, `MobileNav`) so session state is only read in the
 * parts of the tree that actually need it.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary-600 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <div className="relative">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Logo />

          <Suspense fallback={<div className="hidden xl:block" aria-hidden="true" />}>
            <NavLinks />
          </Suspense>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <UserMenu />
            <Suspense fallback={<div className="size-11 xl:hidden" aria-hidden="true" />}>
              <MobileNav />
            </Suspense>
          </div>
        </Container>
      </div>
    </header>
  );
}
