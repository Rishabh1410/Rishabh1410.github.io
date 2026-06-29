import { createFileRoute, Link } from "@tanstack/react-router";
import { products } from "@/data/products";
import { useCart } from "@/store/shop";
import { Reveal } from "@/components/site/Reveal";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Root" },
      { name: "description", content: "Complete your Root order." },
    ],
  }),
  component: Checkout,
});

function Checkout() {
  const items = useCart((s) => s.items);
  const rows = items.map((i) => ({ ...i, product: products.find((p) => p.slug === i.slug)! })).filter((r) => r.product);
  const subtotal = rows.reduce((sum, r) => sum + r.product.price * r.qty, 0);

  return (
    <div className="pt-32 pb-32">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-16">
        <Reveal><p className="eyebrow mb-6">Checkout</p></Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-5xl md:text-6xl text-bone leading-[1.04]">A few details, quietly.</h1>
        </Reveal>
      </header>

      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-16">
        <form onSubmit={(e) => e.preventDefault()} className="lg:col-span-7 space-y-12">
          <Section title="Contact">
            <Field label="Email" type="email" />
            <Field label="Phone" type="tel" />
          </Section>
          <Section title="Shipping">
            <div className="grid sm:grid-cols-2 gap-x-6">
              <Field label="First name" />
              <Field label="Last name" />
            </div>
            <Field label="Address" />
            <div className="grid sm:grid-cols-3 gap-x-6">
              <Field label="City" />
              <Field label="State" />
              <Field label="PIN" />
            </div>
          </Section>
          <Section title="Payment">
            <div className="border border-hairline p-6 text-bone/65 text-sm leading-[1.8] bg-charcoal/40">
              Checkout activates once payments are connected. Until then, your bag is saved and we will notify you when ordering opens.
            </div>
          </Section>
          <button disabled className="w-full px-8 py-5 text-[11px] tracking-[0.24em] uppercase bg-bone/10 text-bone/40 border border-hairline cursor-not-allowed">
            Place Order — Coming Soon
          </button>
        </form>

        <aside className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
          <div className="bg-charcoal p-10">
            <p className="eyebrow mb-8">Your Order</p>
            {rows.length === 0 ? (
              <p className="text-bone/55">Your bag is empty. <Link to="/shop" className="link-underline text-bone">Shop now</Link>.</p>
            ) : (
              <>
                <ul className="space-y-5">
                  {rows.map((r) => (
                    <li key={r.slug} className="flex gap-4">
                      <div className="w-16 h-20 bg-warm overflow-hidden shrink-0">
                        <img src={r.product.image} alt={r.product.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 text-sm">
                        <p className="text-bone">{r.product.name}</p>
                        <p className="text-bone/55">Qty {r.qty}</p>
                      </div>
                      <p className="text-bone text-sm">₹{(r.product.price * r.qty).toLocaleString("en-IN")}</p>
                    </li>
                  ))}
                </ul>
                <div className="hairline my-8" />
                <div className="flex justify-between text-bone/75 text-sm py-1"><span>Subtotal</span><span>₹{subtotal.toLocaleString("en-IN")}</span></div>
                <div className="flex justify-between text-bone/75 text-sm py-1"><span>Shipping</span><span>Calculated next</span></div>
                <div className="flex justify-between text-bone font-display text-2xl mt-4"><span>Total</span><span>₹{subtotal.toLocaleString("en-IN")}</span></div>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <p className="eyebrow mb-6 text-emerald">{title}</p>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({ label, type = "text" }: { label: string; type?: string }) {
  return (
    <label className="block">
      <span className="eyebrow text-bone/55 block mb-2">{label}</span>
      <input type={type} className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors" />
    </label>
  );
}
