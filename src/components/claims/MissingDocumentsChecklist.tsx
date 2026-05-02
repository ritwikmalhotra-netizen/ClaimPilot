import { CheckCircle2, CircleAlert } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MissingDocument } from "@/lib/agent/types";

export function MissingDocumentsChecklist({ items }: { items: MissingDocument[] }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Missing documents</CardTitle>
          <CardDescription>Items to attach before sending or escalating.</CardDescription>
        </div>
      </CardHeader>
      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 size-4" />
            No critical document gaps detected from the case details.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.kind} className="flex items-start gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
              <CircleAlert className="mt-0.5 size-4 text-amber-700" />
              <div>
                <p className="text-sm font-black text-ink">{item.label}</p>
                <p className="mt-1 text-sm leading-6 text-stone-600">{item.reason}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
