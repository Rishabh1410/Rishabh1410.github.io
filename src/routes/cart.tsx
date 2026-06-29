import { createFileRoute, Link } from "@tanstack/react-router";
import { products } from "@/data/products";
import { useCart } from "@/store/shop";
import { LinkButton } from "@/components/site/Button";
import { Reveal } from "@/components/site/Reveal";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Cart — Root" },
      { name: "description", content: "Your Root bag." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const items = useCart((s) => s.items);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);

  const rows = items.map((i) => ({ ...i, product: products.find((p) => p.slug === i.slug)! })).filter((r) => r.product);
  const subtotal = rows.reduce((sum, r) => sum + r.product.price * r.qty, 0);
  const shipping = subtotal > 0 ? 0 : 0;
  const total = subtotal + shipping;

  return (
    <div className="pt-32 pb-32">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-12">
        <Reveal><p className="eyebrow mb-6">Your Bag</p></Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-6xl md:text-7xl text-bone leading-[1.02]">A quiet edit.</h1>
        </Reveal>
      </header>

      {rows.length === 0 ? (
        <div className="text-center px-6">
          <p className="text-bone/55 mb-8">Your bag is empty.</p>
          <LinkButton to="/shop" variant="ghost">Explore the Collection</LinkButton>
        </div>
      ) : (
        <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-16">
          <div className="lg:col-span-8">
            <div className="divide-y divide-hairline border-y border-hairline">
              {rows.map((r) => (
                <div key={r.slug} className="py-8 flex gap-6 items-start">
                  <Link to="/product/$slug" params={{ slug: r.slug }} className="w-28 h-32 bg-warm overflow-hidden shrink-0">
                    <img src={r.product.image} alt={r.product.name} className="w-full h-full object-cover" />
                  </Link>
                  <div className="flex-1">
                    <Link to="/product/$slug" params={{ slug: r.slug }}>
                      <h2 className="font-display text-2xl text-bone link-underline inline-block">{r.product.name}</h2>
                    </Link>
                    <p className="text-bone/55 text-sm italic mt-1">{r.product.tagline}</p>
                    <p className="text-bone/55 text-sm mt-1">{r.product.size}</p>
                    <div className="mt-4 flex items-center gap-4">
                      <div className="flex items-center border border-hairline">
                        <button onClick={() => setQty(r.slug, r.qty - 1)} className="w-10 h-10 text-bone/70 hover:text-bone">−</button>
                        <span className="w-8 text-center text-bone">{r.qty}</span>
                        <button onClick={() => setQty(r.slug, r.qty + 1)} className="w-10 h-10 text-bone/70 hover:text-bone">+</button>
                      </div>
                      <button onClick={() => remove(r.slug)} className="text-bone/55 hover:text-bone text-xs tracking-[0.18em] uppercase link-underline">Remove</button>
                    </div>
                  </div>
                  <p className="text-bone font-display text-xl">₹{(r.product.price * r.qty).toLocaleString("en-IN")}</p>
                </div>
              ))}
            </div>
          </div>
          <aside className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
            <div className="bg-charcoal p-10">
              <p className="eyebrow mb-8">Summary</p>
              <Row label="Subtotal" value={`₹${subtotal.toLocaleString("en-IN")}`} />
              <Row label="Shipping" value={subtotal > 0 ? "Calculated at checkout" : "—"} />
              <div className="hairline my-6" />
              <Row label="Total" value={`₹${total.toLocaleString("en-IN")}`} bold />
              <LinkButton to="/checkout" variant="filled" className="w-full mt-10">Proceed to Checkout</LinkButton>
              <Link to="/shop" className="block text-center mt-4 text-bone/55 text-[11px] tracking-[0.24em] uppercase link-underline">Continue shopping</Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between py-2 ${bold ? "text-bone font-display text-2xl" : "text-bone/75"}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  );
}
