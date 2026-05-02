import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getSubscriptionProvider } from "@/lib/integrations";
import { prisma } from "@/lib/db/prisma";
import { planSchema } from "@/lib/validation/claim";

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = planSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan." }, { status: 400 });
  }

  const auth = await requireApiUser();
  if (!auth.user) return auth.response;
  const currentUser = auth.user;
  const subscriptionProvider = getSubscriptionProvider();
  const subscriptionResult = await subscriptionProvider.changePlan({
    userId: currentUser.id,
    email: currentUser.email,
    currentTier: currentUser.plan.tier,
    targetTier: parsed.data.tier
  });

  const plan = await prisma.subscriptionPlan.findUniqueOrThrow({ where: { tier: parsed.data.tier } });
  const user = await prisma.user.update({
    where: { id: currentUser.id },
    data: { planId: plan.id },
    include: { plan: true }
  });
  return NextResponse.json({ plan: user.plan.tier, subscription: subscriptionResult });
}
