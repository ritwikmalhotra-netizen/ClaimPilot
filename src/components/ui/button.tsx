import type { ButtonHTMLAttributes, AnchorHTMLAttributes } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

const variants = {
  primary: "border-brand-500 bg-brand-500 text-white shadow-sm hover:bg-brand-600",
  secondary: "border-stone-200 bg-white text-ink hover:border-stone-300 hover:bg-stone-50",
  ghost: "border-transparent bg-transparent text-stone-700 hover:bg-white",
  danger: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
};

const sizes = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-10 px-4 text-sm",
  lg: "min-h-12 px-5 text-base"
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border font-black transition disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
};

export function ButtonLink({ className, variant = "primary", size = "md", href, ...props }: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border font-black transition",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
