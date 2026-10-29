import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Reveal } from "@/components/site/Reveal";

const links = [
  { to: "/policies/return", label: "Return Policy" },
  { to: "/policies/refund", label: "Refund Policy" },
  { to: "/policies/privacy", label: "Privacy Policy" },
  { to: "/policies/terms", label: "Terms of Service" },
  { to: "/policies/product-care", label: "Product Care" },
  { to: "/policies/shelf-life", label: "Shelf Life" },
  { to: "/policies/disclaimer", label: "Disclaimer" },
] as const;

export function PolicyLayout({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="pt-32 pb-32">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-16">
        <Reveal>
          <p className="eyebrow mb-6">Policies</p>
        </Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-5xl md:text-6xl lg:text-7xl text-bone leading-[1.02] max-w-4xl">
            {title}
          </h1>
        </Reveal>
        <Reveal delay={200}>
          <p className="eyebrow text-bone/55 mt-8">Last updated · {updated}</p>
        </Reveal>
      </header>
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-12">
        <aside className="lg:col-span-3 lg:sticky lg:top-28 lg:self-start">
          <nav className="border-l border-hairline pl-6 space-y-3">
            {links.map((l) => {
              const active = pathname === l.to;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`block link-underline ${active ? "text-bone" : "text-bone/55 hover:text-bone"}`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <article className="lg:col-span-8 prose-policy">
          <div className="space-y-8 text-bone/75 leading-[1.85]">{children}</div>
        </article>
      </div>
    </div>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p>{children}</p>;
}
export function H2({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-3xl text-bone mt-12 mb-4">{children}</h2>;
}
