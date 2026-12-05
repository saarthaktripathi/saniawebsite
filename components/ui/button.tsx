import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "brand" | "secondary" | "inverse" | "ghost";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-control font-bold tracking-[-0.02em] " +
  "transition-[background-color,color,border-color,box-shadow,transform] duration-150 ease-out " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 min-h-11 text-center";

/** Filled buttons rise 2px onto a soft shadow on hover (hover-capable devices only) and sink on press. */
const lift = "hover:-translate-y-0.5 hover:shadow-lift active:translate-y-px active:scale-[0.985] active:shadow-none";

const variants: Record<Variant, string> = {
  // Brand book p.38: Black Russian button with white Bold text (light theme); Royal on the dark site.
  primary: `bg-btn text-btn-fg hover:bg-btn-hover ${lift}`,
  brand: `bg-royal text-white hover:bg-royal-700 ${lift}`,
  secondary: `border-2 border-fg bg-transparent text-fg hover:bg-fg hover:text-fg-inverse ${lift}`,
  inverse: `bg-white text-ink hover:bg-athens ${lift}`,
  ghost: "text-accent underline-offset-4 hover:underline px-0",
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
