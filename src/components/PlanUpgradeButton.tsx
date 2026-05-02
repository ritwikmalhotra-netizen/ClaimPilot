"use client";

import { useState, useTransition } from "react";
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
  const [error, setError] = useState<string | null>(null);

  function upgrade() {
    startTransition(() => {
      void (async () => {
        setError(null);
        const response = await fetch("/api/billing/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tier })
        });
        const body = await response.json().catch(() => null);

        if (response.status === 401) {
          router.push("/sign-in");
          return;
        }

        if (!response.ok) {
          setError(body?.error ?? "Plan update failed.");
          return;
        }

        if (body?.checkoutUrl) {
          window.location.href = body.checkoutUrl;
          return;
        }

        router.refresh();
      })();
    });
  }

  return (
    <span className="grid gap-2">
      <Button type="button" variant={variant} onClick={upgrade} disabled={isPending}>
        {isPending ? "Updating..." : children}
      </Button>
      {error ? <span className="text-xs font-bold text-red-700">{error}</span> : null}
    </span>
  );
}
