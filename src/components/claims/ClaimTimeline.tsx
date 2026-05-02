import { CheckCircle2 } from "lucide-react";
import { formatDateTime } from "@/lib/format";

type TimelineEvent = {
  id: string;
  title: string;
  description: string;
  type: string;
  createdAt: Date;
};

export function ClaimTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <div className="space-y-4">
      {events.map((event) => (
        <div key={event.id} className="grid grid-cols-[auto,1fr] gap-3">
          <span className="mt-1 grid size-8 place-items-center rounded-full bg-brand-50 text-brand-700">
            <CheckCircle2 className="size-4" />
          </span>
          <div className="rounded-xl border border-stone-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-black text-ink">{event.title}</p>
              <time className="text-xs font-bold text-stone-500">{formatDateTime(event.createdAt)}</time>
            </div>
            <p className="mt-1 text-sm leading-6 text-stone-600">{event.description}</p>
          </div>
        </div>
      ))}
      {events.length === 0 ? <p className="text-sm text-stone-600">No timeline events yet.</p> : null}
    </div>
  );
}
