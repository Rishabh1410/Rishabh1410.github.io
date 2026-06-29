import { createFileRoute, Link } from "@tanstack/react-router";
import { Reveal } from "@/components/site/Reveal";
import type { ReactNode } from "react";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Account — Root" },
      { name: "description", content: "Your Root account." },
    ],
  }),
  component: AccountPage,
});

export function AccountShell({ children }: { children: ReactNode }) {
  return (
    <div className="pt-32 pb-32">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-12">
        <Reveal><p className="eyebrow mb-6">Account</p></Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-6xl md:text-7xl text-bone leading-[1.02]">Welcome back.</h1>
        </Reveal>
      </header>
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-12">
        <aside className="lg:col-span-3 lg:sticky lg:top-28 lg:self-start">
          <nav className="space-y-3 border-l border-hairline pl-6">
            <Link to="/account" className="block text-bone/70 hover:text-bone link-underline" activeProps={{ className: "block text-bone link-underline" }}>Overview</Link>
            <Link to="/account/orders" className="block text-bone/70 hover:text-bone link-underline" activeProps={{ className: "block text-bone link-underline" }}>Orders</Link>
            <Link to="/wishlist" className="block text-bone/70 hover:text-bone link-underline">Wishlist</Link>
            <Link to="/policies/privacy" className="block text-bone/70 hover:text-bone link-underline">Privacy</Link>
          </nav>
        </aside>
        <section className="lg:col-span-9">{children}</section>
      </div>
    </div>
  );
}

function AccountPage() {
  return (
    <AccountShell>
      <div className="bg-charcoal p-10 lg:p-14">
        <p className="eyebrow mb-6">Sign in</p>
        <h2 className="font-display text-4xl text-bone mb-8">Welcome to your account.</h2>
        <form onSubmit={(e) => e.preventDefault()} className="space-y-5 max-w-md">
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">Email</span>
            <input type="email" className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone" />
          </label>
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">Password</span>
            <input type="password" className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone" />
          </label>
          <button disabled className="w-full mt-6 px-8 py-4 text-[11px] tracking-[0.24em] uppercase bg-bone/10 text-bone/40 border border-hairline cursor-not-allowed">
            Sign In — Coming Soon
          </button>
        </form>
      </div>
    </AccountShell>
  );
}
