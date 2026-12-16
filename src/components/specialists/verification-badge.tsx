import { BadgeCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface VerificationBadgeProps {
  /** Only verified practitioners may be listed or booked (BR-38). */
  verified: boolean;
  className?: string;
}

export function VerificationBadge({ verified, className }: VerificationBadgeProps) {
  if (!verified) {
    return (
      <Badge tone="warning" className={className}>
        Awaiting verification
      </Badge>
    );
  }

  return (
    <Badge tone="success" className={className}>
      <BadgeCheck className="size-3.5" aria-hidden="true" />
      Verified
    </Badge>
  );
}

export interface ModeBadgesProps {
  modes: readonly ("ONLINE" | "IN_PERSON")[];
  className?: string;
}

export function ModeBadges({ modes, className }: ModeBadgesProps) {
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      {modes.map((mode) => (
        <Badge key={mode} tone={mode === "ONLINE" ? "info" : "neutral"}>
          {mode === "ONLINE" ? "Online" : "In-person"}
        </Badge>
      ))}
    </span>
  );
}
