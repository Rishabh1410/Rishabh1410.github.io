import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/account/orders")({
  head: () => ({
    meta: [
      { title: "Orders — Root" },
      { name: "description", content: "Your Root orders." },
    ],
  }),
  component: Orders,
});

function Orders() {
  return (
    <div className="bg-charcoal p-10 lg:p-14">
      <p className="eyebrow mb-6">Orders</p>
      <h2 className="font-display text-4xl text-bone mb-6">No orders yet.</h2>
      <p className="text-bone/65 leading-[1.8] max-w-md">
        Once ordering opens, every order you place will appear here — with tracking, receipts and re-order in a single tap.
      </p>
      <Link to="/shop" className="link-underline inline-block mt-8 text-bone text-[11px] tracking-[0.24em] uppercase">Explore the Collection →</Link>
    </div>
  );
}
