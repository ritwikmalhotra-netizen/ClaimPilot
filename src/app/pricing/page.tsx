import { PricingCard } from "@/components/pricing/PricingCard";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

const plans = [
  {
    title: "Free",
    tier: "FREE" as const,
    price: "Rs 0",
    description: "For one-off guidance before contacting the brand.",
    features: ["2 claims", "Basic warranty analysis", "Missing document checklist", "One customer support email draft"]
  },
  {
    title: "Premium",
    tier: "PREMIUM" as const,
    price: "Rs 299/month",
    description: "For consumers who want ClaimPilot to keep the case moving.",
    features: ["Unlimited claims", "Agent Mode", "Follow-up reminders", "Escalation drafts", "Export claim pack"],
    highlighted: true
  },
  {
    title: "Pro / Family",
    tier: "PRO" as const,
    price: "Rs 1,999/month",
    description: "For repair shops, consultants, families, and housing societies.",
    features: ["Bulk case handling", "Premium automation", "Shared case records", "Consultant-ready claim packs"]
  }
];

export default async function PricingPage() {
  const user = await getCurrentUser();

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 lg:px-6">
      <div className="mb-8 max-w-3xl">
        <Badge variant="brand">Current plan: {user?.plan.tier ?? "Visitor"}</Badge>
        <h1 className="mt-4 text-3xl font-black tracking-normal text-ink">Pricing built around claim effort.</h1>
        <p className="mt-3 text-base leading-8 text-stone-600">
          Plan checkout uses the configured payment provider. Local development stays in mock mode; production can use Stripe with your live price IDs.
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {plans.map((plan) => (
          <PricingCard key={plan.tier} {...plan} />
        ))}
      </div>
    </main>
  );
}
