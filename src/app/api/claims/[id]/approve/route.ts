import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { getEmailProvider } from "@/lib/integrations";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const auth = await requireApiUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const action = await prisma.agentAction.findFirst({
    where: {
      claimId: id,
      claim: {
        userId: auth.user.id
      },
      status: "SUGGESTED"
    },
    include: {
      claim: true
    },
    orderBy: { createdAt: "desc" }
  });

  if (!action) {
    return NextResponse.json({ error: "No suggested action is waiting for approval." }, { status: 404 });
  }

  const draft = action.draftId
    ? await prisma.generatedDraft.findUnique({
        where: { id: action.draftId }
      })
    : null;
  const recipient = action.claim.brandSupportEmail ?? process.env.CLAIMPILOT_DEFAULT_BRAND_EMAIL;

  if (!recipient && (process.env.CLAIMPILOT_EMAIL_PROVIDER ?? "mock") !== "mock") {
    return NextResponse.json(
      { error: "Add a brand support email to this claim or set CLAIMPILOT_DEFAULT_BRAND_EMAIL before sending." },
      { status: 400 }
    );
  }

  const emailProvider = getEmailProvider();
  const emailResult = await emailProvider.sendEmail({
    to: recipient,
    from: process.env.CLAIMPILOT_EMAIL_FROM,
    subject: draft ? parseSubject(draft.content, action.title) : action.title,
    text: draft?.content ?? action.description,
    metadata: {
      claimId: id,
      actionId: action.id,
      brand: action.claim.brand,
      productName: action.claim.productName
    }
  });

  await prisma.agentAction.update({
    where: { id: action.id },
    data: {
      status: emailResult.status === "mock_sent" ? "MOCK_SENT" : "COMPLETED",
      approvedAt: new Date(),
      mockSentAt: new Date()
    }
  });

  await prisma.timelineEvent.create({
    data: {
      claimId: id,
      title: "User approved prepared email",
      description: `${emailResult.detail} Provider message ID: ${emailResult.messageId}.`,
      type: "approval"
    }
  });

  await prisma.claim.update({
    where: { id },
    data: {
      status: "WAITING_FOR_RESPONSE",
      nextRecommendedAction: "Wait for brand response"
    }
  });

  return NextResponse.json({ ok: true });
}

function parseSubject(content: string, fallback: string) {
  const subjectLine = content
    .split("\n")
    .find((line) => line.toLowerCase().startsWith("subject:"));

  return subjectLine?.replace(/^subject:\s*/i, "").trim() || fallback;
}
