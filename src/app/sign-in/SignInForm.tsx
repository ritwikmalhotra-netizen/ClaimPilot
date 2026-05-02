"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(googleErrorMessage(searchParams.get("error")));

  function submit(formData: FormData) {
    setError(null);
    startTransition(() => {
      void (async () => {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.get("email"),
            password: formData.get("password")
          })
        });
        const body = await response.json().catch(() => null);

        if (!response.ok) {
          setError(body?.error ?? "Could not sign in.");
          return;
        }

        router.push("/dashboard");
        router.refresh();
      })();
    });
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <h1 className="text-2xl font-black tracking-normal text-ink">Sign in to ClaimPilot</h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">Access your warranty claim cases, reminders, and approved actions.</p>
      <form action={submit} className="mt-6 grid gap-4">
        <label className="grid gap-2 text-sm font-black text-stone-700">
          Email
          <input name="email" type="email" required className="min-h-11 rounded-xl border border-stone-200 px-3" />
        </label>
        <label className="grid gap-2 text-sm font-black text-stone-700">
          Password
          <input name="password" type="password" required className="min-h-11 rounded-xl border border-stone-200 px-3" />
        </label>
        {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p> : null}
        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
          Sign in
        </Button>
      </form>
      <a href="/api/auth/oauth/google" className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-stone-200 bg-white px-4 text-sm font-black text-ink">
        Continue with Google
      </a>
      <p className="mt-5 text-center text-sm text-stone-600">
        New here?{" "}
        <Link href="/sign-up" className="font-black text-brand-700">
          Create an account
        </Link>
      </p>
    </Card>
  );
}

function googleErrorMessage(error: string | null) {
  if (!error) return null;

  const messages: Record<string, string> = {
    "google-not-configured": "Google sign-in is not configured yet.",
    "google-state-invalid": "Google sign-in expired. Please try again.",
    "google-email-not-verified": "Google did not return a verified email for this account.",
    "google-sign-in-failed": "Google sign-in failed. Please try again."
  };

  return messages[error] ?? "Google sign-in failed. Please try again.";
}
