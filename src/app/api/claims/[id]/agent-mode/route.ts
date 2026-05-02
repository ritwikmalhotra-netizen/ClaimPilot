import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { canUseAgentMode } from "@/lib/billing/planGate";
import { analyzeAndPersistClaim } from "@/lib/agent/persistAgentRun";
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

  await prisma.claim.update({
    where: { id },
    data: { agentMode: true }
  });

  await prisma.timelineEvent.create({
    data: {
      claimId: id,
      title: "Agent Mode activated",
      description:
        "ClaimPilot will prepare next actions, reminders, follow-up messages, and escalation materials for user approval.",
      type: "agent_mode"
    }
  });

  await analyzeAndPersistClaim(id, user.plan.tier);

  return NextResponse.json({ ok: true });
}
