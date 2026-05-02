import { LockKeyhole } from "lucide-react";
import { PlanUpgradeButton } from "@/components/PlanUpgradeButton";
import { Card } from "@/components/ui/card";

export function PlanGate({ title, description }: { title: string; description: string }) {
  return (
    <Card className="border-amber-200 bg-amber-50 shadow-none">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-white text-amber-800">
            <LockKeyhole className="size-4" />
          </span>
          <div>
            <p className="font-black text-ink">{title}</p>
            <p className="mt-1 text-sm leading-6 text-stone-700">{description}</p>
          </div>
        </div>
        <PlanUpgradeButton />
      </div>
    </Card>
  );
}
