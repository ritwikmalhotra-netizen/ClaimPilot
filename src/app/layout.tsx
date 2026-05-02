import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AuthNav } from "@/components/layout/AuthNav";
import { getCurrentUser } from "@/lib/auth/guards";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClaimPilot - Warranty Claim Automation",
  description: "Agentic warranty claim preparation, tracking, and escalation MVP."
};

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/claims/new", label: "New claim" },
  { href: "/pricing", label: "Pricing" },
  { href: "/settings", label: "Settings" }
];

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-paper/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:px-6">
            <Link href="/" className="flex items-center gap-3 text-ink">
              <span className="grid size-10 place-items-center rounded-xl border border-brand-100 bg-brand-100 text-brand-700">
                <ShieldCheck className="size-5" />
              </span>
              <span>
                <span className="block text-base font-black">ClaimPilot</span>
                <span className="block text-xs font-medium text-stone-500">Warranty claim agent</span>
              </span>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Main navigation">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-xl px-3 py-2 text-sm font-bold text-stone-600 transition hover:bg-white hover:text-ink"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <AuthNav userName={user?.name} />
            </div>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
