import { prisma } from "@/lib/db/prisma";

export const DEMO_EMAIL = "free@claimpilot.local";

export async function ensurePlans() {
  const plans = [
    {
      tier: "FREE" as const,
      name: "Free",
      priceLabel: "₹0",
      claimLimit: 2,
      description: "Basic warranty explanation and one support draft.",
      features: ["2 claims", "Warranty analysis", "Customer support draft"]
    },
    {
      tier: "PREMIUM" as const,
      name: "Premium",
      priceLabel: "₹299/month",
      claimLimit: null,
      description: "Agent Mode, follow-ups, escalation drafts, reminders, and exports.",
      features: ["Unlimited claims", "Agent Mode", "Escalation pack", "Claim exports"]
    },
    {
      tier: "PRO" as const,
      name: "Pro / Family",
      priceLabel: "₹1,999/month",
      claimLimit: null,
      description: "For families, repair shops, consultants, and housing societies.",
      features: ["Team-ready workflow", "Bulk cases", "Advanced timeline", "Priority templates"]
    }
  ];

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { tier: plan.tier },
      update: plan,
      create: plan
    });
  }
}

export async function getDemoUser() {
  await ensurePlans();

  const freePlan = await prisma.subscriptionPlan.findUniqueOrThrow({
    where: { tier: "FREE" }
  });

  return prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: {
      name: "Demo Consumer",
      email: DEMO_EMAIL,
      planId: freePlan.id
    },
    include: {
      plan: true,
      _count: {
        select: {
          claims: true
        }
      }
    }
  });
}

export async function upgradeDemoUser(tier: "FREE" | "PREMIUM" | "PRO") {
  await ensurePlans();

  const plan = await prisma.subscriptionPlan.findUniqueOrThrow({
    where: { tier }
  });

  return prisma.user.update({
    where: { email: DEMO_EMAIL },
    data: { planId: plan.id },
    include: { plan: true }
  });
}
