"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bot, Check, MailCheck, MessageSquareReply, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AgentNextActionCard({
  claimId,
  title,
  description,
  canUsePremium,
  agentMode
}: {
  claimId: string;
  title: string;
  description: string;
  canUsePremium: boolean;
  agentMode: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(endpoint: string) {
    setError(null);
    startTransition(() => {
      void (async () => {
        const response = await fetch(endpoint, { method: "POST" });
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          setError(body?.error ?? "Action failed.");
          return;
        }
        router.refresh();
      })();
    });
  }

  return (
    <Card className="border-brand-100 bg-brand-50/70">
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            <Bot className="size-5 text-brand-700" />
            Next recommended action
          </CardTitle>
          <CardDescription>{title}</CardDescription>
        </div>
      </CardHeader>
      <p className="text-sm leading-6 text-stone-700">{description}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button type="button" onClick={() => run(`/api/claims/${claimId}/approve`)} disabled={isPending}>
          <MailCheck className="size-4" />
          Approve prepared email
        </Button>
        <Button type="button" variant="secondary" onClick={() => run(`/api/claims/${claimId}/replied`)} disabled={isPending}>
          <MessageSquareReply className="size-4" />
          Company replied
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => run(`/api/claims/${claimId}/agent-mode`)}
          disabled={isPending || agentMode}
        >
          <Check className="size-4" />
          {agentMode ? "Agent Mode on" : "Activate Agent Mode"}
        </Button>
        <Button
          type="button"
          variant="danger"
          onClick={() => run(`/api/claims/${claimId}/escalate`)}
          disabled={isPending || !canUsePremium}
        >
          <ShieldAlert className="size-4" />
          Escalate
        </Button>
      </div>
      {!canUsePremium ? (
        <p className="mt-3 text-xs font-bold text-amber-800">Agent Mode and escalation are Premium features.</p>
      ) : null}
      {error ? <p className="mt-3 text-sm font-bold text-red-700">{error}</p> : null}
    </Card>
  );
}
