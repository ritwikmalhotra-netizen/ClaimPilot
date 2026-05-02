"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function SignUpForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(formData: FormData) {
    setError(null);
    startTransition(() => {
      void (async () => {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.get("name"),
            email: formData.get("email"),
            password: formData.get("password")
          })
        });
        const body = await response.json().catch(() => null);

        if (!response.ok) {
          setError(body?.error ?? "Could not create account.");
          return;
        }

        router.push("/dashboard");
        router.refresh();
      })();
    });
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <h1 className="text-2xl font-black tracking-normal text-ink">Create your ClaimPilot account</h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">Start with 2 free claim cases. Upgrade when you need Agent Mode.</p>
      <form action={submit} className="mt-6 grid gap-4">
        <label className="grid gap-2 text-sm font-black text-stone-700">
          Name
          <input name="name" required className="min-h-11 rounded-xl border border-stone-200 px-3" />
        </label>
        <label className="grid gap-2 text-sm font-black text-stone-700">
          Email
          <input name="email" type="email" required className="min-h-11 rounded-xl border border-stone-200 px-3" />
        </label>
        <label className="grid gap-2 text-sm font-black text-stone-700">
          Password
          <input name="password" type="password" minLength={8} required className="min-h-11 rounded-xl border border-stone-200 px-3" />
        </label>
        {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p> : null}
        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
          Create account
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-black text-brand-700">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
