import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { canUseAgentMode } from "@/lib/billing/planGate";
import { prisma } from "@/lib/db/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const auth = await requireApiUser();
  if (!auth.user) return auth.response;
  const user = auth.user;
  const gate = canUseAgentMode(user.plan.tier);

  if (!gate.allowed) {
    return NextResponse.json({ error: gate.reason }, { status: 403 });
  }

  const { id } = await context.params;
  const claim = await prisma.claim.findFirst({ where: { id, userId: user.id } });

  if (!claim) {
    return NextResponse.json({ error: "Claim not found." }, { status: 404 });
  }

  const escalationDraft = await prisma.generatedDraft.findFirst({
    where: {
      claimId: id,
      type: "ESCALATION_EMAIL"
    }
  });

  await prisma.agentAction.create({
    data: {
      claimId: id,
      draftId: escalationDraft?.id,
      type: "ESCALATE",
      title: "Prepare escalation pack",
      description:
        "Use the escalation email, timeline, and documents to raise the issue with the brand grievance team or consumer support channel.",
      status: "SUGGESTED",
      dueAt: new Date()
    }
  });

  await prisma.timelineEvent.create({
    data: {
      claimId: id,
      title: "Escalation pack prepared",
      description: "ClaimPilot prepared a premium escalation action. Nothing is filed or sent without approval.",
      type: "escalation"
    }
  });

  await prisma.claim.update({
    where: { id },
    data: {
      status: "ESCALATED",
      nextRecommendedAction: "Review and approve escalation pack"
    }
  });

  return NextResponse.json({ ok: true });
}
