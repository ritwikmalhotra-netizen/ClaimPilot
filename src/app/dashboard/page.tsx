import Link from "next/link";
import { ArrowRight, CalendarClock, Plus } from "lucide-react";
import { ClaimStatusBadge } from "@/components/claims/ClaimStatusBadge";
import { PlanUpgradeButton } from "@/components/PlanUpgradeButton";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { compact, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireCurrentUser();
  const claims = await prisma.claim.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      followUpReminders: {
        where: { completed: false },
        orderBy: { dueAt: "asc" },
        take: 2
      }
    }
  });

  const upcoming = await prisma.followUpReminder.findMany({
    where: {
      claim: { userId: user.id },
      completed: false
    },
    orderBy: { dueAt: "asc" },
    take: 5,
    include: {
      claim: true
    }
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-black uppercase text-brand-700">Case dashboard</p>
          <h1 className="mt-1 text-3xl font-black tracking-normal text-ink">Warranty claims</h1>
          <p className="mt-2 text-sm text-stone-600">Track each case as a structured claim file, not a chat thread.</p>
        </div>
        <ButtonLink href="/claims/new">
          <Plus className="size-4" />
          Start a warranty claim
        </ButtonLink>
      </div>

      {user.plan.tier === "FREE" ? (
        <Card className="mb-6 border-amber-200 bg-amber-50">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-black text-ink">Free plan: {Math.max(0, 2 - user._count.claims)} claims left</p>
              <p className="mt-1 text-sm leading-6 text-stone-700">Upgrade to unlock Agent Mode, follow-up reminders, escalation drafts, and exports.</p>
            </div>
            <PlanUpgradeButton />
          </div>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.4fr,0.8fr]">
        <section className="grid gap-4">
          {claims.map((claim) => (
            <Link key={claim.id} href={`/claims/${claim.id}`} className="block">
              <Card className="shadow-none transition hover:border-brand-500 hover:bg-brand-50/40">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <ClaimStatusBadge status={claim.status} />
                      {claim.agentMode ? <Badge variant="brand">Agent Mode</Badge> : null}
                    </div>
                    <h2 className="text-xl font-black tracking-normal text-ink">
                      {claim.brand} {claim.productName}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-stone-600">{compact(claim.issueDescription, 180)}</p>
                  </div>
                  <ArrowRight className="size-5 text-stone-400" />
                </div>
                <div className="mt-4 grid gap-3 text-sm text-stone-600 sm:grid-cols-3">
                  <span>Purchased {formatDate(claim.purchaseDate)}</span>
                  <span>{claim.warrantyEligibilityEstimate ?? "Analysis pending"}</span>
                  <span>{claim.nextRecommendedAction ?? "Next action pending"}</span>
                </div>
              </Card>
            </Link>
          ))}
          {claims.length === 0 ? (
            <Card className="grid place-items-center py-14 text-center">
              <h2 className="text-xl font-black text-ink">No claims yet</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-stone-600">Create a claim to see generated drafts, timeline events, and next actions.</p>
              <ButtonLink href="/claims/new" className="mt-5">
                Start first claim
              </ButtonLink>
            </Card>
          ) : null}
        </section>

        <aside className="grid gap-5 self-start">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Plan status</CardTitle>
                <CardDescription>{user.plan.description}</CardDescription>
              </div>
              <Badge variant="brand">{user.plan.tier}</Badge>
            </CardHeader>
            <div className="grid grid-cols-3 gap-3 text-center">
              <Metric label="Claims" value={claims.length.toString()} />
              <Metric label="Open" value={claims.filter((claim) => !["RESOLVED", "CLOSED"].includes(claim.status)).length.toString()} />
              <Metric label="Due" value={upcoming.length.toString()} />
            </div>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Upcoming follow-ups</CardTitle>
                <CardDescription>Premium reminders created by Agent Mode.</CardDescription>
              </div>
              <CalendarClock className="size-5 text-brand-700" />
            </CardHeader>
            <div className="space-y-3">
              {upcoming.map((reminder) => (
                <Link key={reminder.id} href={`/claims/${reminder.claimId}`} className="block rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <p className="font-black text-ink">{reminder.title}</p>
                  <p className="mt-1 text-sm text-stone-600">
                    {reminder.claim.brand} {reminder.claim.productName} · {formatDate(reminder.dueAt)}
                  </p>
                </Link>
              ))}
              {upcoming.length === 0 ? <p className="text-sm leading-6 text-stone-600">No follow-ups scheduled yet.</p> : null}
            </div>
          </Card>
        </aside>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
      <p className="text-2xl font-black text-ink">{value}</p>
      <p className="mt-1 text-xs font-bold uppercase text-stone-500">{label}</p>
    </div>
  );
}
