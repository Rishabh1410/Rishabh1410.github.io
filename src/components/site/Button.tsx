import { Link } from "@tanstack/react-router";
import type { ComponentProps } from "react";

type Variant = "filled" | "ghost" | "warm";
type CommonProps = { variant?: Variant; className?: string };

const base =
  "inline-flex items-center justify-center gap-3 px-8 py-4 text-[11px] tracking-[0.24em] uppercase transition-all duration-500 border";

const styles: Record<Variant, string> = {
  filled: "bg-emerald border-emerald text-bone hover:bg-forest hover:border-forest",
  ghost: "bg-transparent border-bone/40 text-bone hover:border-bone hover:bg-bone/5",
  warm: "bg-ink border-ink text-bone hover:bg-emerald hover:border-emerald",
};

export function LinkButton({
  variant = "filled",
  className = "",
  ...rest
}: CommonProps & ComponentProps<typeof Link>) {
  return <Link className={`${base} ${styles[variant]} ${className}`} {...rest} />;
}

export function Button({
  variant = "filled",
  className = "",
  ...rest
}: CommonProps & ComponentProps<"button">) {
  return <button className={`${base} ${styles[variant]} ${className}`} {...rest} />;
}
