import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";

type StripeEvent = {
  type: string;
  data?: {
    object?: {
      id?: string;
      metadata?: {
        userId?: string;
        targetTier?: "FREE" | "PREMIUM" | "PRO";
      };
      customer?: string;
    };
  };
};

export async function POST(request: NextRequest) {
  const rawBody = await request.text();

  if ((process.env.CLAIMPILOT_PAYMENT_PROVIDER ?? "mock") === "stripe") {
    const signature = request.headers.get("stripe-signature");
    if (!verifyStripeSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
    }
  }

  const event = JSON.parse(rawBody) as StripeEvent;

  if (event.type === "checkout.session.completed" || event.type === "customer.subscription.updated") {
    const userId = event.data?.object?.metadata?.userId;
    const targetTier = event.data?.object?.metadata?.targetTier;

    if (userId && targetTier) {
      const plan = await prisma.subscriptionPlan.findUnique({ where: { tier: targetTier } });

      if (plan) {
        await prisma.user.update({
          where: { id: userId },
          data: {
            planId: plan.id,
            stripeCustomerId: typeof event.data?.object?.customer === "string" ? event.data.object.customer : undefined
          }
        });
      }
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const userId = event.data?.object?.metadata?.userId;
    const freePlan = await prisma.subscriptionPlan.findUnique({ where: { tier: "FREE" } });

    if (userId && freePlan) {
      await prisma.user.update({
        where: { id: userId },
        data: { planId: freePlan.id }
      });
    }
  }

  return NextResponse.json({ received: true });
}

function verifyStripeSignature(rawBody: string, header: string | null) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret || !header) {
    return false;
  }

  const parts = Object.fromEntries(header.split(",").map((part) => part.split("=")));
  const timestamp = parts.t;
  const signature = parts.v1;

  if (!timestamp || !signature) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const signatureBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  if (signatureBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(signatureBuffer, expectedBuffer);
}
