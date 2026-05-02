import type { ComponentType } from "react";
import { Bell, Mail, MessageCircle, UserRound } from "lucide-react";
import { PlanUpgradeButton } from "@/components/PlanUpgradeButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireCurrentUser();

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 lg:px-6">
      <div className="mb-6">
        <p className="text-sm font-black uppercase text-brand-700">Settings</p>
        <h1 className="mt-1 text-3xl font-black tracking-normal text-ink">Profile and plan</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.9fr,1.1fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="size-5 text-brand-700" />
                User profile
              </CardTitle>
              <CardDescription>Local demo identity for the MVP.</CardDescription>
            </div>
          </CardHeader>
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="font-bold text-stone-500">Name</dt>
              <dd className="mt-1 font-black text-ink">{user.name}</dd>
            </div>
            <div>
              <dt className="font-bold text-stone-500">Email</dt>
              <dd className="mt-1 font-black text-ink">{user.email}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Plan status</CardTitle>
              <CardDescription>{user.plan.description}</CardDescription>
            </div>
            <Badge variant="brand">{user.plan.tier}</Badge>
          </CardHeader>
          <div className="flex flex-wrap gap-3">
            <PlanUpgradeButton tier="FREE" variant="secondary">
              Switch to Free
            </PlanUpgradeButton>
            <PlanUpgradeButton tier="PREMIUM">Upgrade to Premium</PlanUpgradeButton>
            <PlanUpgradeButton tier="PRO" variant="secondary">
              Try Pro
            </PlanUpgradeButton>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bell className="size-5 text-brand-700" />
                Notification preferences
              </CardTitle>
              <CardDescription>Mock settings for future email and WhatsApp reminder integrations.</CardDescription>
            </div>
          </CardHeader>
          <div className="grid gap-3 md:grid-cols-2">
            <Preference icon={Mail} title="Email reminders" enabled={user.notificationEmail} />
            <Preference icon={MessageCircle} title="WhatsApp reminders" enabled={user.notificationWhatsapp} />
          </div>
        </Card>
      </div>
    </main>
  );
}

function Preference({
  icon: Icon,
  title,
  enabled
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  enabled: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-4">
      <div className="flex items-center gap-3">
        <Icon className="size-5 text-brand-700" />
        <p className="font-black text-ink">{title}</p>
      </div>
      <span className={`rounded-full px-3 py-1 text-xs font-black ${enabled ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"}`}>
        {enabled ? "On" : "Off"}
      </span>
    </div>
  );
}
