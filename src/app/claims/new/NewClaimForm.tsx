"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { FileUploadBox } from "@/components/claims/FileUploadBox";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const steps = ["Product", "Issue", "Evidence"];

export function NewClaimForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<Record<string, string[] | undefined>>({});
  const [isPending, startTransition] = useTransition();

  const progress = useMemo(() => Math.round(((step + 1) / steps.length) * 100), [step]);

  function submit(formData: FormData) {
    setError(null);
    setIssues({});
    startTransition(() => {
      void (async () => {
        const response = await fetch("/api/claims", {
          method: "POST",
          body: formData
        });
        const body = await response.json().catch(() => null);

        if (!response.ok) {
          setError(body?.error ?? "Unable to create claim.");
          setIssues(body?.issues ?? {});
          return;
        }

        router.push(`/claims/${body.claimId}`);
        router.refresh();
      })();
    });
  }

  return (
    <form action={submit} className="space-y-5">
      <Card>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-black uppercase text-brand-700">Step {step + 1} of 3</p>
            <h1 className="mt-1 text-2xl font-black tracking-normal text-ink">Start a warranty claim</h1>
          </div>
          <div className="h-2 w-44 overflow-hidden rounded-full bg-stone-100">
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="mb-6 grid gap-2 sm:grid-cols-3">
          {steps.map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(index)}
              className={`rounded-xl border px-3 py-2 text-sm font-black ${
                index === step ? "border-brand-500 bg-brand-50 text-brand-700" : "border-stone-200 bg-white text-stone-500"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={step === 0 ? "grid gap-4 md:grid-cols-2" : "hidden"}>
            <Field label="Product name" name="productName" placeholder="iPhone 15, 7kg washing machine, office chair" issues={issues} required />
            <Field label="Brand / company" name="brand" placeholder="Apple, LG, Wakefit" issues={issues} required />
            <Field label="Brand support email" name="brandSupportEmail" type="email" placeholder="support@brand.com" issues={issues} />
            <Field label="Product category" name="category" placeholder="Phone, appliance, furniture" issues={issues} required />
            <Field label="Purchase date" name="purchaseDate" type="date" issues={issues} required />
            <Field label="Warranty duration in months" name="warrantyDurationMonths" type="number" placeholder="12" issues={issues} />
            <Field label="Invoice / order number" name="invoiceNumber" placeholder="INV-2026-1042" issues={issues} />
            <Field label="Seller / platform" name="sellerPlatform" placeholder="Amazon, Croma, local dealer" issues={issues} />
            <label className="grid gap-2 text-sm font-black text-stone-700">
              Preferred resolution
              <select name="preferredResolution" className="min-h-11 rounded-xl border border-stone-200 bg-white px-3">
                <option value="repair">Free repair</option>
                <option value="replacement">Replacement</option>
                <option value="refund">Refund</option>
                <option value="service_visit">Service visit</option>
                <option value="other">Other</option>
              </select>
            </label>
        </div>

        <div className={step === 1 ? "grid gap-4" : "hidden"}>
            <TextArea
              label="Issue description"
              name="issueDescription"
              placeholder="Explain what failed, when it started, troubleshooting already attempted, and impact."
              rows={7}
              issues={issues}
              required
            />
            <TextArea
              label="Service-center response, if any"
              name="serviceCenterResponse"
              placeholder="Paste rejection, delay message, paid quote, job sheet text, or leave blank."
              rows={5}
              issues={issues}
            />
        </div>

        <div className={step === 2 ? "grid gap-4 md:grid-cols-2" : "hidden"}>
            <FileUploadBox name="invoice" label="Invoice" helper="PDF or photo" />
            <FileUploadBox name="warrantyCard" label="Warranty card" helper="Policy terms, seal, or serial" />
            <FileUploadBox name="productPhotos" label="Product photos" helper="Defect and serial label" accept=".png,.jpg,.jpeg,.webp" />
            <FileUploadBox name="serviceMessage" label="Service message" helper="Chat, email, job sheet, or estimate" />
        </div>

        {error ? <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p> : null}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button type="button" variant="secondary" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0}>
            <ArrowLeft className="size-4" />
            Back
          </Button>
          {step < steps.length - 1 ? (
            <Button type="button" onClick={() => setStep((value) => Math.min(steps.length - 1, value + 1))}>
              Next
              <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
              Create claim case
            </Button>
          )}
        </div>
      </Card>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  placeholder,
  issues,
  required = false
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  issues: Record<string, string[] | undefined>;
  required?: boolean;
}) {
  return (
    <label className="grid gap-2 text-sm font-black text-stone-700">
      {label}
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        aria-required={required}
        className="min-h-11 rounded-xl border border-stone-200 bg-white px-3 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
      />
      {issues[name]?.[0] ? <span className="text-xs font-bold text-red-700">{issues[name]?.[0]}</span> : null}
    </label>
  );
}

function TextArea({
  label,
  name,
  placeholder,
  rows,
  issues,
  required = false
}: {
  label: string;
  name: string;
  placeholder: string;
  rows: number;
  issues: Record<string, string[] | undefined>;
  required?: boolean;
}) {
  return (
    <label className="grid gap-2 text-sm font-black text-stone-700">
      {label}
      <textarea
        name={name}
        rows={rows}
        placeholder={placeholder}
        aria-required={required}
        className="rounded-xl border border-stone-200 bg-white p-3 leading-6 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
      />
      {issues[name]?.[0] ? <span className="text-xs font-bold text-red-700">{issues[name]?.[0]}</span> : null}
    </label>
  );
}
