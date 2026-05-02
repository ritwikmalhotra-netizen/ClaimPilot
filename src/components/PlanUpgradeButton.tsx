"use client";

import { useTransition } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { PlanTier } from "@/lib/billing/planGate";

export function PlanUpgradeButton({
  tier = "PREMIUM",
  children = "Upgrade to Premium",
  variant = "primary"
}: {
  tier?: PlanTier;
  children?: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function upgrade() {
    startTransition(() => {
      void (async () => {
        const response = await fetch("/api/billing/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tier })
        });
        const body = await response.json().catch(() => null);

        if (body?.checkoutUrl) {
          window.location.href = body.checkoutUrl;
          return;
        }

        router.refresh();
      })();
    });
  }

  return (
    <Button type="button" variant={variant} onClick={upgrade} disabled={isPending}>
      {isPending ? "Updating..." : children}
    </Button>
  );
}
