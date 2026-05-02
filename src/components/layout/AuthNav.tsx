"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import Link from "next/link";

export function AuthNav({ userName }: { userName?: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function signOut() {
    startTransition(() => {
      void (async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      })();
    });
  }

  if (!userName) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/sign-in" className="rounded-xl px-3 py-2 text-sm font-black text-stone-600 hover:bg-white hover:text-ink">
          Sign in
        </Link>
        <Link href="/sign-up" className="rounded-xl bg-brand-500 px-3 py-2 text-sm font-black text-white hover:bg-brand-600">
          Sign up
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-black text-stone-700 sm:inline-flex">
        {userName}
      </span>
      <button
        type="button"
        onClick={signOut}
        disabled={isPending}
        className="rounded-xl px-3 py-2 text-sm font-black text-stone-600 hover:bg-white hover:text-ink disabled:opacity-50"
      >
        {isPending ? "Signing out..." : "Sign out"}
      </button>
    </div>
  );
}
