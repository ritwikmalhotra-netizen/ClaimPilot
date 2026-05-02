import { Badge } from "@/components/ui/badge";
import { titleCase } from "@/lib/format";

const statusVariant: Record<string, "neutral" | "success" | "warning" | "danger" | "brand"> = {
  DRAFT: "neutral",
  ANALYZING: "brand",
  READY_TO_SEND: "warning",
  SENT_TO_BRAND: "brand",
  WAITING_FOR_RESPONSE: "warning",
  FOLLOW_UP_DUE: "danger",
  ESCALATED: "danger",
  RESOLVED: "success",
  CLOSED: "neutral"
};

export function ClaimStatusBadge({ status }: { status: string }) {
  return <Badge variant={statusVariant[status] ?? "neutral"}>{titleCase(status)}</Badge>;
}
