import { PlanGate } from "@/components/PlanGate";
import { canCreateClaim } from "@/lib/billing/planGate";
import { requireCurrentUser } from "@/lib/auth/guards";
import { NewClaimForm } from "./NewClaimForm";

export const dynamic = "force-dynamic";

export default async function NewClaimPage() {
  const user = await requireCurrentUser();
  const gate = canCreateClaim({
    tier: user.plan.tier,
    claimCount: user._count.claims
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 lg:px-6">
      {!gate.allowed ? (
        <PlanGate title="Free claim limit reached" description={gate.reason ?? "Upgrade to create more warranty claim cases."} />
      ) : (
        <NewClaimForm />
      )}
    </main>
  );
}
