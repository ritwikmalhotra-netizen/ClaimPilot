"use client";

import { useState } from "react";
import { Copy, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function GeneratedDraftCard({
  title,
  content,
  isLocked = false
}: {
  title: string;
  content: string;
  isLocked?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copyDraft() {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <Card className="shadow-none">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-black text-ink">{title}</h3>
        {isLocked ? (
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-black text-amber-800">
            <LockKeyhole className="size-3.5" />
            Premium
          </span>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={copyDraft}>
            <Copy className="size-4" />
            {copied ? "Copied" : "Copy"}
          </Button>
        )}
      </div>
      {isLocked ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4 text-sm leading-6 text-stone-600">
          Upgrade to Premium to generate follow-ups, escalation drafts, and export-ready claim packs.
        </p>
      ) : (
        <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm leading-6 text-stone-700">
          {content}
        </pre>
      )}
    </Card>
  );
}
