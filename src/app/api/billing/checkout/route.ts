import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { getSubscriptionProvider } from "@/lib/integrations";
import { planSchema } from "@/lib/validation/claim";

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (!auth.user) return auth.response;

  const body = await request.json();
  const parsed = planSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan." }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? request.headers.get("origin") ?? "http://localhost:3000";
  const subscriptionProvider = getSubscriptionProvider();
  const checkout = await subscriptionProvider.createCheckoutSession({
    userId: auth.user.id,
    email: auth.user.email,
    currentTier: auth.user.plan.tier,
    targetTier: parsed.data.tier,
    successUrl: `${appUrl}/dashboard?billing=success`,
    cancelUrl: `${appUrl}/pricing?billing=cancelled`
  });

  if (checkout.status === "mock_active") {
    const plan = await prisma.subscriptionPlan.findUniqueOrThrow({ where: { tier: parsed.data.tier } });
    await prisma.user.update({
      where: { id: auth.user.id },
      data: { planId: plan.id }
    });
  }

  return NextResponse.json(checkout);
}
