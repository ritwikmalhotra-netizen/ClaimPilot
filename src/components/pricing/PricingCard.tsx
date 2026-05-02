import { CheckCircle2 } from "lucide-react";
import { PlanUpgradeButton } from "@/components/PlanUpgradeButton";
import { Card } from "@/components/ui/card";
import type { PlanTier } from "@/lib/billing/planGate";

export function PricingCard({
  title,
  price,
  description,
  features,
  tier,
  highlighted = false
}: {
  title: string;
  price: string;
  description: string;
  features: string[];
  tier: PlanTier;
  highlighted?: boolean;
}) {
  return (
    <Card className={highlighted ? "border-brand-500 bg-brand-50" : ""}>
      <div className="mb-5">
        <p className="text-sm font-black uppercase text-brand-700">{title}</p>
        <p className="mt-2 text-3xl font-black text-ink">{price}</p>
        <p className="mt-2 text-sm leading-6 text-stone-600">{description}</p>
      </div>
      <ul className="mb-5 space-y-3">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-sm text-stone-700">
            <CheckCircle2 className="mt-0.5 size-4 text-brand-700" />
            {feature}
          </li>
        ))}
      </ul>
      <PlanUpgradeButton tier={tier} variant={highlighted ? "primary" : "secondary"}>
        {tier === "FREE" ? "Use Free" : `Choose ${title}`}
      </PlanUpgradeButton>
    </Card>
  );
}
