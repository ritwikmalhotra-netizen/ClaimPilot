import Link from "next/link";
import { ArrowRight, Bell, ClipboardCheck, FileText, ShieldCheck, TimerReset } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const steps = [
  {
    icon: FileText,
    title: "Create the case",
    body: "Add product details, purchase date, invoice number, issue description, and service-center response."
  },
  {
    icon: ClipboardCheck,
    title: "Agent prepares documents",
    body: "ClaimPilot estimates warranty eligibility, detects missing proof, and generates calm professional drafts."
  },
  {
    icon: Bell,
    title: "Approve next actions",
    body: "Premium Agent Mode prepares follow-ups and escalation packs, but never sends without approval."
  }
];

export default function LandingPage() {
  return (
    <main>
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <HeroCaseScene />
        <div className="relative z-10 mx-auto flex min-h-[680px] max-w-7xl items-end px-4 pb-12 pt-24 lg:px-6">
          <div className="max-w-3xl">
            <p className="mb-4 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm font-black backdrop-blur">
              Warranty claims, handled like cases
            </p>
            <h1 className="text-4xl font-black tracking-normal sm:text-6xl">
              ClaimPilot prepares, tracks, and escalates warranty claims.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-stone-200">
              A public-ready case-handling website for consumers chasing brands, sellers, and service centers. Free users get
              clear guidance and basic drafts. Premium users get an approval-first agent workflow.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/claims/new" size="lg">
                Start a warranty claim
                <ArrowRight className="size-5" />
              </ButtonLink>
              <ButtonLink href="/dashboard" variant="secondary" size="lg">
                View dashboard
              </ButtonLink>
            </div>
            <p className="mt-5 text-sm font-medium text-stone-300">
              ClaimPilot helps prepare and organize warranty claim communication. It is not a law firm and does not guarantee outcomes.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-16 lg:px-6">
        <div className="max-w-3xl">
          <p className="text-sm font-black uppercase text-brand-700">The problem</p>
          <h2 className="mt-2 text-3xl font-black tracking-normal text-ink">Consumers lose time because every warranty claim becomes admin work.</h2>
          <p className="mt-4 text-base leading-8 text-stone-600">
            Invoices go missing, service centers delay, brands ask for repeated proof, and rejected claims often arrive without clear written reasons.
            ClaimPilot turns that scattered communication into a structured case file with deadlines, drafts, and next steps.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((step) => (
            <Card key={step.title} className="shadow-none">
              <step.icon className="mb-4 size-7 text-brand-700" />
              <h3 className="font-black text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-stone-600">{step.body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y border-stone-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 lg:grid-cols-[0.8fr,1.2fr] lg:px-6">
          <div>
            <p className="text-sm font-black uppercase text-brand-700">Free vs Premium</p>
            <h2 className="mt-2 text-3xl font-black tracking-normal text-ink">Start with guidance, upgrade when the case needs persistence.</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="shadow-none">
              <h3 className="text-xl font-black">Free</h3>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-stone-700">
                <li>2 warranty claims</li>
                <li>Warranty eligibility explanation</li>
                <li>Missing document checklist</li>
                <li>One customer support draft</li>
              </ul>
            </Card>
            <Card className="border-brand-500 bg-brand-50 shadow-none">
              <h3 className="text-xl font-black">Premium Agent Mode</h3>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-stone-700">
                <li>Unlimited claims</li>
                <li>Follow-up reminders and timeline</li>
                <li>Escalation drafts and claim pack export</li>
                <li>Approval-first mock email actions</li>
              </ul>
            </Card>
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-14 lg:px-6">
        <div className="rounded-xl border border-brand-100 bg-brand-50 p-6 sm:flex sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-normal text-ink">Ready to build the first case?</h2>
            <p className="mt-2 text-sm leading-6 text-stone-700">ClaimPilot creates a structured case file before any message is sent.</p>
          </div>
          <Link
            href="/claims/new"
            className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 font-black text-white transition hover:bg-brand-600 sm:mt-0"
          >
            Start a warranty claim
            <ArrowRight className="size-5" />
          </Link>
        </div>
      </section>
    </main>
  );
}

function HeroCaseScene() {
  return (
    <div className="absolute inset-0 z-0 opacity-80" aria-hidden="true">
      <div className="absolute inset-0 bg-[#17201d]" />
      <div className="absolute inset-x-0 bottom-0 h-72 bg-brand-700/45" />
      <div className="absolute left-[8%] top-24 hidden w-72 rounded-xl border border-white/15 bg-white/12 p-4 backdrop-blur md:block">
        <div className="mb-4 flex items-center gap-2 text-sm font-black">
          <ShieldCheck className="size-4" />
          Claim case
        </div>
        <div className="space-y-3">
          <div className="h-3 w-4/5 rounded bg-white/40" />
          <div className="h-3 w-2/3 rounded bg-white/25" />
          <div className="h-20 rounded-xl border border-white/15 bg-white/10" />
        </div>
      </div>
      <div className="absolute right-[8%] top-36 hidden w-80 rounded-xl border border-white/15 bg-white/12 p-4 backdrop-blur lg:block">
        <div className="mb-3 flex items-center gap-2 text-sm font-black">
          <TimerReset className="size-4" />
          Follow-up schedule
        </div>
        <div className="space-y-3">
          <div className="h-10 rounded-xl bg-emerald-300/25" />
          <div className="h-10 rounded-xl bg-amber-300/25" />
          <div className="h-10 rounded-xl bg-red-300/25" />
        </div>
      </div>
      <div className="absolute bottom-16 right-[18%] hidden w-96 rounded-xl border border-white/15 bg-white/12 p-4 backdrop-blur md:block">
        <div className="mb-4 h-4 w-40 rounded bg-white/35" />
        <div className="grid gap-3">
          <div className="h-3 w-full rounded bg-white/35" />
          <div className="h-3 w-11/12 rounded bg-white/20" />
          <div className="h-3 w-9/12 rounded bg-white/20" />
        </div>
      </div>
    </div>
  );
}
