import { PrismaClient, type DraftType, type PlanTier } from "@prisma/client";
import { runWarrantyAgent } from "../src/lib/agent/warrantyAgent";
import { hashPassword } from "../src/lib/auth/password";
import type { AgentClaimInput } from "../src/lib/agent/types";

const prisma = new PrismaClient();

async function main() {
  const freePlan = await upsertPlan("FREE", "Free", "₹0", 2, "Basic warranty analysis and one support draft.", [
    "2 claims",
    "Warranty analysis",
    "Customer support draft"
  ]);
  const premiumPlan = await upsertPlan("PREMIUM", "Premium", "₹299/month", null, "Agent Mode, reminders, escalation drafts, and exports.", [
    "Unlimited claims",
    "Agent Mode",
    "Follow-up reminders",
    "Escalation pack"
  ]);
  await upsertPlan("PRO", "Pro / Family", "₹1,999/month", null, "For repair shops, consultants, and housing societies.", [
    "Bulk case handling",
    "Shared case records",
    "Premium automation"
  ]);

  const freeUser = await prisma.user.upsert({
    where: { email: "free@claimpilot.local" },
    update: { planId: freePlan.id, passwordHash: await hashPassword("claimpilot123") },
    create: {
      name: "Demo Consumer",
      email: "free@claimpilot.local",
      passwordHash: await hashPassword("claimpilot123"),
      planId: freePlan.id
    }
  });

  const premiumUser = await prisma.user.upsert({
    where: { email: "premium@claimpilot.local" },
    update: { planId: premiumPlan.id, passwordHash: await hashPassword("claimpilot123") },
    create: {
      name: "Premium Demo User",
      email: "premium@claimpilot.local",
      passwordHash: await hashPassword("claimpilot123"),
      planId: premiumPlan.id,
      notificationWhatsapp: true
    }
  });

  await prisma.claim.deleteMany({
    where: {
      invoiceNumber: {
        in: ["CP-PHONE-001", "CP-WASH-002", "CP-LAPTOP-003"]
      }
    }
  });

  await createSampleClaim(freeUser.id, "FREE", {
    productName: "Pixel 8",
    brand: "Google",
    category: "Phone",
    purchaseDate: new Date("2026-01-12"),
    warrantyDurationMonths: 12,
    invoiceNumber: "CP-PHONE-001",
    issueDescription:
      "The phone display started flickering and the touch response becomes unreliable after 20 minutes of use. There is no physical damage.",
    preferredResolution: "repair",
    sellerPlatform: "Flipkart",
    serviceCenterResponse: "Service center asked for invoice and product photos before registering the warranty job.",
    documents: ["INVOICE", "PRODUCT_PHOTO"],
    status: "READY_TO_SEND"
  });

  await createSampleClaim(premiumUser.id, "PREMIUM", {
    productName: "7kg front-load washing machine",
    brand: "LG",
    category: "Appliance",
    purchaseDate: new Date("2025-09-04"),
    warrantyDurationMonths: 24,
    invoiceNumber: "CP-WASH-002",
    issueDescription:
      "The washing machine stops mid-cycle and shows an error code. A technician visited once but the issue remains unresolved after repeated calls.",
    preferredResolution: "service_visit",
    sellerPlatform: "Croma",
    serviceCenterResponse: "Service center said the part is pending and has not confirmed a repair date for more than two weeks.",
    documents: ["INVOICE", "WARRANTY_CARD", "SERVICE_MESSAGE"],
    status: "WAITING_FOR_RESPONSE"
  });

  await createSampleClaim(premiumUser.id, "PREMIUM", {
    productName: "ThinkPad laptop",
    brand: "Lenovo",
    category: "Electronics",
    purchaseDate: new Date("2024-11-20"),
    warrantyDurationMonths: 36,
    invoiceNumber: "CP-LAPTOP-003",
    issueDescription:
      "The laptop motherboard failed during normal use. The service center issued a paid repair quote even though the warranty period appears active.",
    preferredResolution: "repair",
    sellerPlatform: "Lenovo Online Store",
    serviceCenterResponse: "Paid repair quote shared without written explanation of why warranty coverage is not being honored.",
    documents: ["INVOICE", "WARRANTY_CARD", "PRODUCT_PHOTO", "SERVICE_MESSAGE"],
    status: "FOLLOW_UP_DUE"
  });

  console.log("ClaimPilot seed data created.");
}

async function upsertPlan(
  tier: PlanTier,
  name: string,
  priceLabel: string,
  claimLimit: number | null,
  description: string,
  features: string[]
) {
  return prisma.subscriptionPlan.upsert({
    where: { tier },
    update: { name, priceLabel, claimLimit, description, features },
    create: { tier, name, priceLabel, claimLimit, description, features }
  });
}

async function createSampleClaim(userId: string, planTier: "FREE" | "PREMIUM" | "PRO", input: AgentClaimInput) {
  const output = runWarrantyAgent(input);
  const premium = planTier !== "FREE";

  const claim = await prisma.claim.create({
    data: {
      userId,
      productName: input.productName,
      brand: input.brand,
      category: input.category,
      purchaseDate: input.purchaseDate,
      warrantyDurationMonths: input.warrantyDurationMonths,
      invoiceNumber: input.invoiceNumber,
      issueDescription: input.issueDescription,
      preferredResolution: input.preferredResolution,
      sellerPlatform: input.sellerPlatform,
      serviceCenterResponse: input.serviceCenterResponse,
      status: input.status ?? "READY_TO_SEND",
      agentMode: premium,
      warrantyEligibilityEstimate: output.eligibility.label,
      missingDocuments: output.missingDocuments,
      riskFlags: output.riskFlags,
      nextRecommendedAction: output.nextAction.title,
      documents: {
        create: (input.documents ?? []).map((kind) => ({
          type: kind,
          fileName: `${kind.toLowerCase()}-sample.pdf`,
          fileUrl: "#",
          mimeType: "application/pdf",
          size: 12000
        }))
      }
    }
  });

  const drafts: Array<{ type: DraftType; title: string; content: string; isPremium?: boolean }> = [
    { type: "WARRANTY_ANALYSIS", title: "Warranty eligibility analysis", content: output.drafts.warrantyAnalysis },
    { type: "CUSTOMER_SUPPORT_EMAIL", title: "Customer support email", content: output.drafts.customerSupportEmail }
  ];

  if (premium) {
    drafts.push(
      { type: "WHATSAPP_MESSAGE", title: "Short WhatsApp/message version", content: output.drafts.whatsappMessage, isPremium: true },
      { type: "FOLLOW_UP_EMAIL", title: "Follow-up email", content: output.drafts.followUpEmail, isPremium: true },
      { type: "ESCALATION_EMAIL", title: "Escalation email", content: output.drafts.escalationEmail, isPremium: true }
    );
  }

  await prisma.generatedDraft.createMany({
    data: drafts.map((draft) => ({ claimId: claim.id, ...draft, isPremium: draft.isPremium ?? false }))
  });

  await prisma.agentAction.create({
    data: {
      claimId: claim.id,
      type: output.nextAction.type,
      title: output.nextAction.title,
      description: output.nextAction.description,
      dueAt: output.nextAction.dueAt
    }
  });

  await prisma.timelineEvent.createMany({
    data: [
      {
        claimId: claim.id,
        title: "Seed sample claim created",
        description: "Demo case imported for product testing.",
        type: "seed"
      },
      ...output.timelineEvents.map((event) => ({
        claimId: claim.id,
        title: event.title,
        description: event.description,
        type: event.type
      }))
    ]
  });

  if (premium) {
    await prisma.followUpReminder.createMany({
      data: output.reminders.map((reminder) => ({
        claimId: claim.id,
        title: reminder.title,
        dueAt: reminder.dueAt
      }))
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
