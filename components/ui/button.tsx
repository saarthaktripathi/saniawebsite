import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "brand" | "secondary" | "inverse" | "ghost";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-control font-bold tracking-[-0.02em] transition-colors " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 min-h-11 text-center";

const variants: Record<Variant, string> = {
  // Brand book p.38: Black Russian button with white Bold text.
  primary: "bg-ink text-white hover:bg-ink-700",
  brand: "bg-royal text-white hover:bg-royal-700",
  secondary: "border-2 border-ink bg-transparent text-ink hover:bg-ink hover:text-white",
  inverse: "bg-white text-ink hover:bg-athens",
  ghost: "text-royal underline-offset-4 hover:underline px-0",
};

const sizes: Record<Size, string> = {
  md: "px-5 py-2.5 text-small md:text-body",
  lg: "px-6 py-3.5 text-body md:text-[1.25rem]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = ""): string {
  return `${base} ${variants[variant]} ${variant === "ghost" ? "" : sizes[size]} ${extra}`.trim();
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  ...rest
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link href={href} className={buttonClass(variant, size, className)} {...rest} />;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />;
}
