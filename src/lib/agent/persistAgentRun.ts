import type { DraftType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { isPremiumLike } from "@/lib/billing/planGate";
import { runWarrantyAgent } from "@/lib/agent/warrantyAgent";
import { getNotificationProvider } from "@/lib/integrations";
import type { AgentClaimInput, DocumentKind } from "@/lib/agent/types";

export async function analyzeAndPersistClaim(claimId: string, planTier: string) {
  const claim = await prisma.claim.findUniqueOrThrow({
    where: { id: claimId },
    include: {
      documents: true,
      user: true
    }
  });

  const input: AgentClaimInput = {
    productName: claim.productName,
    brand: claim.brand,
    category: claim.category,
    purchaseDate: claim.purchaseDate,
    warrantyDurationMonths: claim.warrantyDurationMonths,
    invoiceNumber: claim.invoiceNumber,
    issueDescription: claim.issueDescription,
    preferredResolution: claim.preferredResolution,
    sellerPlatform: claim.sellerPlatform,
    serviceCenterResponse: claim.serviceCenterResponse,
    status: claim.status,
    documents: claim.documents.map((doc) => doc.type as DocumentKind)
  };

  const output = runWarrantyAgent(input);
  const premium = isPremiumLike(planTier);

  await prisma.generatedDraft.deleteMany({ where: { claimId } });
  await prisma.followUpReminder.deleteMany({ where: { claimId } });

  const draftInputs: Array<{
    type: DraftType;
    title: string;
    content: string;
    isPremium?: boolean;
  }> = [
    {
      type: "WARRANTY_ANALYSIS",
      title: "Warranty eligibility analysis",
      content: output.drafts.warrantyAnalysis
    },
    {
      type: "CUSTOMER_SUPPORT_EMAIL",
      title: "Customer support email",
      content: output.drafts.customerSupportEmail
    }
  ];

  if (premium) {
    draftInputs.push(
      {
        type: "WHATSAPP_MESSAGE",
        title: "Short WhatsApp/message version",
        content: output.drafts.whatsappMessage,
        isPremium: true
      },
      {
        type: "FOLLOW_UP_EMAIL",
        title: "Follow-up email",
        content: output.drafts.followUpEmail,
        isPremium: true
      },
      {
        type: "ESCALATION_EMAIL",
        title: "Escalation email",
        content: output.drafts.escalationEmail,
        isPremium: true
      }
    );
  }

  const createdDrafts = await Promise.all(
    draftInputs.map((draft) =>
      prisma.generatedDraft.create({
        data: {
          claimId,
          type: draft.type,
          title: draft.title,
          content: draft.content,
          isPremium: draft.isPremium ?? false
        }
      })
    )
  );

  const supportDraft = createdDrafts.find((draft) => draft.type === "CUSTOMER_SUPPORT_EMAIL");

  await prisma.agentAction.deleteMany({
    where: {
      claimId,
      status: "SUGGESTED"
    }
  });

  await prisma.agentAction.create({
    data: {
      claimId,
      draftId: supportDraft?.id,
      type: output.nextAction.type,
      title: output.nextAction.title,
      description: output.nextAction.description,
      dueAt: output.nextAction.dueAt
    }
  });

  if (premium) {
    const notificationProvider = getNotificationProvider();

    await prisma.followUpReminder.createMany({
      data: output.reminders.map((reminder) => ({
        claimId,
        title: reminder.title,
        dueAt: reminder.dueAt
      }))
    });

    await Promise.all(
      output.reminders.map((reminder) => {
        const channels = new Set<"email" | "whatsapp" | "sms" | "in_app">(["in_app"]);

        if (claim.user.notificationEmail) {
          channels.add("email");
        }

        if (claim.user.notificationWhatsapp) {
          channels.add("whatsapp");
        }

        return notificationProvider.scheduleReminder({
          userId: claim.userId,
          claimId,
          title: reminder.title,
          dueAt: reminder.dueAt,
          channels: Array.from(channels),
          metadata: {
            brand: claim.brand,
            productName: claim.productName
          }
        });
      })
    );
  }

  await prisma.timelineEvent.createMany({
    data: output.timelineEvents.map((event) => ({
      claimId,
      title: event.title,
      description: event.description,
      type: event.type
    }))
  });

  const missingDocuments = output.missingDocuments as unknown as Prisma.InputJsonValue;
  const riskFlags = output.riskFlags as unknown as Prisma.InputJsonValue;

  return prisma.claim.update({
    where: { id: claimId },
    data: {
      status: "READY_TO_SEND",
      warrantyEligibilityEstimate: output.eligibility.label,
      missingDocuments,
      riskFlags,
      nextRecommendedAction: output.nextAction.title
    }
  });
}
