import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const auth = await requireApiUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const claim = await prisma.claim.findFirst({ where: { id, userId: auth.user.id } });

  if (!claim) {
    return NextResponse.json({ error: "Claim not found." }, { status: 404 });
  }

  await prisma.timelineEvent.create({
    data: {
      claimId: id,
      title: "Company response recorded",
      description: "The user marked that the brand or service center replied. Review the response before taking the next step.",
      type: "response"
    }
  });

  await prisma.claim.update({
    where: { id },
    data: {
      status: "READY_TO_SEND",
      nextRecommendedAction: "Review company reply and prepare next response"
    }
  });

  return NextResponse.json({ ok: true });
}
