import { prisma } from "@/lib/db/prisma";

export async function getFreePlanId() {
  const plan = await prisma.subscriptionPlan.upsert({
    where: { tier: "FREE" },
    update: {},
    create: {
      tier: "FREE",
      name: "Free",
      priceLabel: "Rs 0",
      claimLimit: 2,
      description: "Basic warranty explanation and one support draft.",
      features: ["2 claims", "Warranty analysis", "Customer support draft"]
    }
  });

  return plan.id;
}
