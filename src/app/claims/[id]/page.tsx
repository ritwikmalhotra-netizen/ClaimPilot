import { notFound } from "next/navigation";
import { AgentNextActionCard } from "@/components/claims/AgentNextActionCard";
import { ClaimStatusBadge } from "@/components/claims/ClaimStatusBadge";
import { ClaimTimeline } from "@/components/claims/ClaimTimeline";
import { ExportClaimPackButton } from "@/components/claims/ExportClaimPackButton";
import { GeneratedDraftCard } from "@/components/claims/GeneratedDraftCard";
import { MissingDocumentsChecklist } from "@/components/claims/MissingDocumentsChecklist";
import { PlanGate } from "@/components/PlanGate";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentUser } from "@/lib/auth/guards";
import { canExportClaimPack, canUseAgentMode, isPremiumLike } from "@/lib/billing/planGate";
import { prisma } from "@/lib/db/prisma";
import { formatDate, formatDateTime, titleCase } from "@/lib/format";
import type { MissingDocument, RiskFlag } from "@/lib/agent/types";

export const dynamic = "force-dynamic";

type ClaimDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ClaimDetailPage({ params }: ClaimDetailPageProps) {
  const { id } = await params;
  const user = await requireCurrentUser();
  const claim = await prisma.claim.findFirst({
    where: {
      id,
      userId: user.id
    },
    include: {
      documents: true,
      generatedDrafts: { orderBy: { createdAt: "asc" } },
      agentActions: { orderBy: { createdAt: "desc" } },
      timelineEvents: { orderBy: { createdAt: "desc" } },
      followUpReminders: { orderBy: { dueAt: "asc" } }
    }
  });

  if (!claim) {
    notFound();
  }

  const canPremium = canUseAgentMode(user.plan.tier).allowed;
  const exportGate = canExportClaimPack(user.plan.tier);
  const suggestedAction = claim.agentActions.find((action) => action.status === "SUGGESTED") ?? claim.agentActions[0];
  const missingDocuments = (claim.missingDocuments ?? []) as unknown as MissingDocument[];
  const riskFlags = (claim.riskFlags ?? []) as unknown as RiskFlag[];
  const draftByType = new Map(claim.generatedDrafts.map((draft) => [draft.type, draft]));
  const exportContent = buildExportPack(claim, missingDocuments, riskFlags);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <ClaimStatusBadge status={claim.status} />
            <Badge variant={claim.agentMode ? "brand" : "neutral"}>{claim.agentMode ? "Agent Mode active" : "Manual approval mode"}</Badge>
          </div>
          <h1 className="text-3xl font-black tracking-normal text-ink">
            {claim.brand} {claim.productName}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-stone-600">
            {claim.issueDescription}
          </p>
        </div>
        {exportGate.allowed ? (
          <ExportClaimPackButton fileName={`claimpilot-${claim.id}.md`} content={exportContent} />
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.15fr,0.85fr]">
        <section className="grid gap-5">
          {suggestedAction ? (
            <AgentNextActionCard
              claimId={claim.id}
              title={suggestedAction.title}
              description={suggestedAction.description}
              canUsePremium={canPremium}
              agentMode={claim.agentMode}
            />
          ) : null}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Agent analysis</CardTitle>
                <CardDescription>Deterministic case review, warranty estimate, risk flags, and next step.</CardDescription>
              </div>
            </CardHeader>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryItem label="Warranty" value={claim.warrantyEligibilityEstimate ?? "Pending"} />
              <SummaryItem label="Purchase" value={formatDate(claim.purchaseDate)} />
              <SummaryItem label="Resolution" value={titleCase(claim.preferredResolution)} />
              <SummaryItem label="Next action" value={claim.nextRecommendedAction ?? "Pending"} />
            </div>
            <div className="mt-5 grid gap-3">
              {riskFlags.length ? (
                riskFlags.map((risk) => (
                  <div key={risk.label} className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <p className="font-black text-amber-900">{risk.label}</p>
                    <p className="mt-1 text-sm leading-6 text-stone-700">{risk.detail}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
                  No major risk flags detected from the current information.
                </div>
              )}
            </div>
          </Card>

          <MissingDocumentsChecklist items={missingDocuments} />

          <section className="grid gap-4">
            <div>
              <h2 className="text-lg font-black tracking-normal text-ink">Generated documents</h2>
              <p className="mt-1 text-sm leading-6 text-stone-600">Professional drafts generated for approval-first claim handling.</p>
            </div>
            <div className="grid gap-4">
              {claim.generatedDrafts.map((draft) => (
                <GeneratedDraftCard key={draft.id} title={draft.title} content={draft.content} />
              ))}
              {!isPremiumLike(user.plan.tier) ? (
                <>
                  <GeneratedDraftCard title="Follow-up email" content="" isLocked />
                  <GeneratedDraftCard title="Escalation email" content="" isLocked />
                </>
              ) : null}
              {isPremiumLike(user.plan.tier) && !draftByType.has("ESCALATION_EMAIL") ? (
                <PlanGate title="Escalation draft not generated yet" description="Activate Agent Mode or rerun analysis to prepare escalation material." />
              ) : null}
            </div>
          </section>
        </section>

        <aside className="grid gap-5 self-start">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Claim summary</CardTitle>
                <CardDescription>Case facts used by the agent.</CardDescription>
              </div>
            </CardHeader>
            <dl className="grid gap-3 text-sm">
              <Fact label="Category" value={claim.category} />
              <Fact label="Brand email" value={claim.brandSupportEmail ?? process.env.CLAIMPILOT_DEFAULT_BRAND_EMAIL ?? "Not provided"} />
              <Fact label="Seller/platform" value={claim.sellerPlatform ?? "Not provided"} />
              <Fact label="Invoice/order" value={claim.invoiceNumber ?? "Not provided"} />
              <Fact label="Warranty duration" value={claim.warrantyDurationMonths ? `${claim.warrantyDurationMonths} months` : "Unknown"} />
              <Fact label="Created" value={formatDateTime(claim.createdAt)} />
            </dl>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Uploaded files</CardTitle>
                <CardDescription>Evidence files stored through the configured storage provider.</CardDescription>
              </div>
            </CardHeader>
            <div className="space-y-3">
              {claim.documents.map((document) => (
                <a
                  key={document.id}
                  href={document.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-xl border border-stone-200 bg-stone-50 p-3 hover:border-brand-500"
                >
                  <p className="font-black text-ink">{titleCase(document.type)}</p>
                  <p className="mt-1 truncate text-sm text-stone-600">{document.fileName}</p>
                </a>
              ))}
              {claim.documents.length === 0 ? <p className="text-sm leading-6 text-stone-600">No files uploaded yet.</p> : null}
            </div>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Approval actions</CardTitle>
                <CardDescription>Email preparation is mocked and approval-first.</CardDescription>
              </div>
            </CardHeader>
            <div className="space-y-3">
              {claim.agentActions.map((action) => (
                <div key={action.id} className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-black text-ink">{action.title}</p>
                    <Badge variant={action.status === "MOCK_SENT" ? "success" : "neutral"}>{titleCase(action.status)}</Badge>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-stone-600">{action.description}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Follow-up reminders</CardTitle>
                <CardDescription>Premium response windows prepared by the agent.</CardDescription>
              </div>
            </CardHeader>
            <div className="space-y-3">
              {claim.followUpReminders.map((reminder) => (
                <div key={reminder.id} className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <p className="font-black text-ink">{reminder.title}</p>
                  <p className="mt-1 text-sm text-stone-600">{formatDate(reminder.dueAt)}</p>
                </div>
              ))}
              {!claim.followUpReminders.length ? <p className="text-sm leading-6 text-stone-600">No reminders created yet.</p> : null}
            </div>
          </Card>

          {!exportGate.allowed ? (
            <PlanGate title="Export is premium" description="Upgrade to export a markdown claim pack with summary, drafts, checklist, and timeline." />
          ) : null}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Timeline</CardTitle>
                <CardDescription>Every case-handling action is recorded.</CardDescription>
              </div>
            </CardHeader>
            <ClaimTimeline events={claim.timelineEvents} />
          </Card>
        </aside>
      </div>
    </main>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
      <p className="text-xs font-black uppercase text-stone-500">{label}</p>
      <p className="mt-1 text-sm font-black text-ink">{value}</p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[9rem,1fr] gap-3">
      <dt className="font-bold text-stone-500">{label}</dt>
      <dd className="font-bold text-ink">{value}</dd>
    </div>
  );
}

function buildExportPack(
  claim: {
    id: string;
    productName: string;
    brand: string;
    brandSupportEmail: string | null;
    category: string;
    purchaseDate: Date;
    issueDescription: string;
    preferredResolution: string;
    warrantyEligibilityEstimate: string | null;
    nextRecommendedAction: string | null;
    generatedDrafts: Array<{ title: string; content: string }>;
    timelineEvents: Array<{ title: string; description: string; createdAt: Date }>;
  },
  missingDocuments: MissingDocument[],
  riskFlags: RiskFlag[]
) {
  return `# ClaimPilot Claim Pack

## Claim Summary
- Claim ID: ${claim.id}
- Product: ${claim.brand} ${claim.productName}
- Brand support email: ${claim.brandSupportEmail ?? process.env.CLAIMPILOT_DEFAULT_BRAND_EMAIL ?? "Not provided"}
- Category: ${claim.category}
- Purchase date: ${formatDate(claim.purchaseDate)}
- Preferred resolution: ${titleCase(claim.preferredResolution)}
- Warranty estimate: ${claim.warrantyEligibilityEstimate ?? "Pending"}
- Next recommended action: ${claim.nextRecommendedAction ?? "Pending"}

## Issue
${claim.issueDescription}

## Missing Document Checklist
${missingDocuments.length ? missingDocuments.map((item) => `- ${item.label}: ${item.reason}`).join("\n") : "- No critical gaps detected."}

## Risk Flags
${riskFlags.length ? riskFlags.map((risk) => `- ${risk.label}: ${risk.detail}`).join("\n") : "- No major risk flags detected."}

## Generated Drafts
${claim.generatedDrafts.map((draft) => `### ${draft.title}\n\n${draft.content}`).join("\n\n")}

## Timeline
${claim.timelineEvents.map((event) => `- ${formatDateTime(event.createdAt)}: ${event.title} - ${event.description}`).join("\n")}

Disclaimer: ClaimPilot helps prepare and organize warranty claim communication. It is not a law firm and does not guarantee outcomes.
`;
}
