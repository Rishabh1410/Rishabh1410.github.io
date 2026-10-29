import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Reveal } from "@/components/site/Reveal";

export const Route = createFileRoute("/account")({
  component: AccountLayout,
});

function AccountLayout() {
  return (
    <div className="pt-32 pb-32">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-12">
        <Reveal>
          <p className="eyebrow mb-6">Account</p>
        </Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-6xl md:text-7xl text-bone leading-[1.02]">
            Welcome back.
          </h1>
        </Reveal>
      </header>
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-12">
        <aside className="lg:col-span-3 lg:sticky lg:top-28 lg:self-start">
          <nav className="space-y-3 border-l border-hairline pl-6">
            <Link
              to="/account"
              className="block text-bone/70 hover:text-bone link-underline"
              activeOptions={{ exact: true }}
              activeProps={{ className: "block text-bone link-underline" }}
            >
              Overview
            </Link>
            <Link
              to="/account/orders"
              className="block text-bone/70 hover:text-bone link-underline"
              activeProps={{ className: "block text-bone link-underline" }}
            >
              Orders
            </Link>
            <Link to="/wishlist" className="block text-bone/70 hover:text-bone link-underline">
              Wishlist
            </Link>
            <Link
              to="/policies/privacy"
              className="block text-bone/70 hover:text-bone link-underline"
            >
              Privacy
            </Link>
          </nav>
        </aside>
        <section className="lg:col-span-9">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
