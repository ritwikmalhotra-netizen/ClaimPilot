import type { PlanTier } from "@/lib/billing/planGate";

export type SubscriptionChangeInput = {
  userId: string;
  email: string;
  currentTier: string;
  targetTier: PlanTier;
};

export type SubscriptionChangeResult = {
  provider: string;
  status: "mock_active" | "checkout_required" | "active";
  externalSubscriptionId?: string;
  checkoutUrl?: string;
  detail: string;
};

export type CheckoutSessionInput = {
  userId: string;
  email: string;
  currentTier: string;
  targetTier: PlanTier;
  successUrl: string;
  cancelUrl: string;
};

export type CheckoutSessionResult = {
  provider: string;
  status: "mock_active" | "checkout_created";
  checkoutUrl?: string;
  externalSessionId?: string;
  detail: string;
};

export type SubscriptionProvider = {
  changePlan(input: SubscriptionChangeInput): Promise<SubscriptionChangeResult>;
  createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult>;
};

export class MockSubscriptionProvider implements SubscriptionProvider {
  async changePlan(input: SubscriptionChangeInput): Promise<SubscriptionChangeResult> {
    return {
      provider: "mock",
      status: "mock_active",
      externalSubscriptionId: `mock-sub-${input.userId}-${input.targetTier.toLowerCase()}`,
      detail: `Local demo plan changed from ${input.currentTier} to ${input.targetTier}. No payment was collected.`
    };
  }

  async createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    return {
      provider: "mock",
      status: "mock_active",
      externalSessionId: `mock-checkout-${input.userId}-${input.targetTier.toLowerCase()}`,
      detail: `Mock checkout completed for ${input.targetTier}. No payment was collected.`
    };
  }
}

export class ProductionSubscriptionProviderPlaceholder implements SubscriptionProvider {
  async changePlan(_input: SubscriptionChangeInput): Promise<SubscriptionChangeResult> {
    void _input;

    if (!process.env.PAYMENTS_API_KEY) {
      throw new Error("PAYMENTS_API_KEY is required when CLAIMPILOT_PAYMENT_PROVIDER is not mock.");
    }

    throw new Error(
      "Production subscriptions are not implemented yet. Replace ProductionSubscriptionProviderPlaceholder with Stripe, Razorpay, Paddle, or another billing provider."
    );
  }

  async createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    if ((process.env.CLAIMPILOT_PAYMENT_PROVIDER ?? "mock") === "stripe") {
      return createStripeCheckoutSession(input);
    }

    if (!process.env.PAYMENTS_API_KEY) {
      throw new Error("PAYMENTS_API_KEY is required when CLAIMPILOT_PAYMENT_PROVIDER is not mock.");
    }

    throw new Error(
      "Production checkout is not implemented for this payment provider. Add a provider-specific implementation here."
    );
  }
}

export function getSubscriptionProvider(): SubscriptionProvider {
  if ((process.env.CLAIMPILOT_PAYMENT_PROVIDER ?? "mock") === "mock") {
    return new MockSubscriptionProvider();
  }

  return new ProductionSubscriptionProviderPlaceholder();
}

async function createStripeCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const priceId = input.targetTier === "PRO" ? process.env.STRIPE_PRICE_ID_PRO : process.env.STRIPE_PRICE_ID_PREMIUM;

  if (!secretKey || !priceId) {
    throw new Error("STRIPE_SECRET_KEY and the matching STRIPE_PRICE_ID_* value are required for Stripe checkout.");
  }

  const params = new URLSearchParams({
    mode: "subscription",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    "customer_email": input.email,
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    "metadata[userId]": input.userId,
    "metadata[targetTier]": input.targetTier,
    "subscription_data[metadata][userId]": input.userId,
    "subscription_data[metadata][targetTier]": input.targetTier
  });

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params
  });
  const body = (await response.json()) as { id?: string; url?: string; error?: { message?: string } };

  if (!response.ok || !body.url) {
    throw new Error(body.error?.message ?? "Stripe checkout session could not be created.");
  }

  return {
    provider: "stripe",
    status: "checkout_created",
    checkoutUrl: body.url,
    externalSessionId: body.id,
    detail: "Stripe checkout session created."
  };
}
