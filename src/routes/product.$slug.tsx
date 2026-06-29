import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { products, ASSETS } from "@/data/products";
import { Reveal } from "@/components/site/Reveal";
import { ProductCard } from "@/components/site/ProductCard";
import { Button } from "@/components/site/Button";
import { useCart, useRecent, useWishlist } from "@/store/shop";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/product/$slug")({
  loader: ({ params }) => {
    const product = products.find((p) => p.slug === params.slug);
    if (!product) throw notFound();
    return product;
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `${loaderData.name} — Root · Truly Natural` },
            { name: "description", content: loaderData.short },
            { property: "og:title", content: `${loaderData.name} — Root` },
            { property: "og:description", content: loaderData.short },
            { property: "og:image", content: loaderData.image },
            { property: "twitter:image", content: loaderData.image },
          ],
        }
      : { meta: [] },
  notFoundComponent: () => (
    <div className="pt-40 text-center px-6">
      <h1 className="font-display text-5xl text-bone">Product not found</h1>
      <Link to="/shop" className="link-underline mt-6 inline-block text-bone/70 text-[11px] tracking-[0.24em] uppercase">Shop the Collection</Link>
    </div>
  ),
  errorComponent: () => <div className="pt-40 text-center text-bone/60">Something went wrong.</div>,
  component: ProductPage,
});

function ProductPage() {
  const product = Route.useLoaderData();
  const [active, setActive] = useState(0);
  const [tab, setTab] = useState<"ingredients" | "benefits" | "directions" | "howToUse" | "shelfLife">("ingredients");
  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState(false);
  const add = useCart((s) => s.add);
  const wishHas = useWishlist((s) => s.items.includes(product.slug));
  const wishToggle = useWishlist((s) => s.toggle);
  const push = useRecent((s) => s.push);
  const recentSlugs = useRecent((s) => s.items);

  useEffect(() => {
    push(product.slug);
    setActive(0);
  }, [product.slug, push]);

  const gallery = [product.image, product.altImage ?? ASSETS.collection, ASSETS.collection].filter(Boolean) as string[];

  const related = products.filter((p) => p.slug !== product.slug).slice(0, 2);
  const recent = recentSlugs
    .filter((s) => s !== product.slug)
    .map((s: string) => products.find((p) => p.slug === s))
    .filter(Boolean)
    .slice(0, 3) as typeof products;

  const tabContent: Record<typeof tab, React.ReactNode> = {
    ingredients: (
      <ul className="grid sm:grid-cols-2 gap-x-10 gap-y-3">
        {product.ingredients.map((i: string) => (
          <li key={i} className="flex items-center gap-3 border-b border-hairline py-3 text-bone/85">
            <span className="text-emerald">✦</span>{i}
          </li>
        ))}
      </ul>
    ),
    benefits: (
      <ul className="space-y-3">
        {product.benefits.map((b: string) => (
          <li key={b} className="flex gap-4 text-bone/85"><span className="text-emerald mt-1">—</span>{b}</li>
        ))}
      </ul>
    ),
    directions: (
      <ol className="space-y-4">
        {product.directions.map((d: string, i: number) => (
          <li key={d} className="flex gap-5">
            <span className="font-display text-emerald text-xl">{String(i + 1).padStart(2, "0")}</span>
            <span className="text-bone/85">{d}</span>
          </li>
        ))}
      </ol>
    ),
    howToUse: (
      <ol className="space-y-4">
        {product.howToUse.map((d: string, i: number) => (
          <li key={d} className="flex gap-5">
            <span className="font-display text-emerald text-xl">{String(i + 1).padStart(2, "0")}</span>
            <span className="text-bone/85">{d}</span>
          </li>
        ))}
      </ol>
    ),
    shelfLife: <p className="text-bone/85 leading-[1.8]">{product.shelfLife}</p>,
  };

  return (
    <div className="pt-28">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-10 lg:gap-16">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div className="grid grid-cols-[80px_1fr] gap-4">
            <div className="flex lg:flex-col gap-3 order-2 lg:order-1">
              {gallery.map((src, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  className={`aspect-square w-20 overflow-hidden border ${active === i ? "border-emerald" : "border-hairline opacity-60 hover:opacity-100"}`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setZoom(true)}
              className="order-1 lg:order-2 relative aspect-[4/5] overflow-hidden bg-warm cursor-zoom-in"
            >
              <img src={gallery[active]} alt={product.name} className="absolute inset-0 w-full h-full object-cover" />
            </button>
          </div>
        </div>

        {/* Detail */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
          <Link to="/shop" className="eyebrow text-bone/55 hover:text-bone">← Shop</Link>
          <h1 className="font-display text-5xl md:text-6xl text-bone leading-[1.04] mt-6">{product.name}</h1>
          <p className="text-bone/55 mt-3 italic">{product.tagline}</p>
          <div className="hairline my-8" />
          <p className="text-bone/75 leading-[1.85] text-lg">{product.short}</p>

          <div className="mt-10 flex items-baseline justify-between">
            <p className="font-display text-3xl text-bone">₹{product.price.toLocaleString("en-IN")}</p>
            <p className="eyebrow text-bone/55">{product.size}</p>
          </div>

          <div className="mt-8 flex items-center gap-3">
            <div className="flex items-center border border-hairline">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-12 h-12 text-bone/70 hover:text-bone">−</button>
              <span className="w-10 text-center text-bone">{qty}</span>
              <button onClick={() => setQty((q) => q + 1)} className="w-12 h-12 text-bone/70 hover:text-bone">+</button>
            </div>
            <Button variant="filled" className="flex-1" onClick={() => add(product.slug, qty)}>
              Add to Bag
            </Button>
          </div>
          <button
            onClick={() => wishToggle(product.slug)}
            className="mt-3 w-full text-center py-4 text-[11px] tracking-[0.24em] uppercase border border-hairline text-bone/80 hover:bg-bone/5"
          >
            {wishHas ? "✓ Saved to Wishlist" : "Add to Wishlist"}
          </button>

          <div className="mt-12">
            <div className="flex gap-6 flex-wrap border-b border-hairline">
              {(
                [
                  ["ingredients", "Ingredients"],
                  ["benefits", "Benefits"],
                  ["directions", "Directions"],
                  ["howToUse", "How To Use"],
                  ["shelfLife", "Shelf Life"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`pb-3 text-[11px] tracking-[0.24em] uppercase transition-colors ${tab === k ? "text-bone border-b border-emerald -mb-px" : "text-bone/45 hover:text-bone/80"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="py-8 min-h-[180px]">{tabContent[tab]}</div>
          </div>
        </aside>
      </div>

      {/* Reviews */}
      <section className="mx-auto max-w-[1500px] px-6 lg:px-12 mt-32">
        <Reveal><p className="eyebrow mb-6">Reviews</p></Reveal>
        <Reveal delay={100}>
          <h2 className="font-display text-4xl md:text-5xl text-bone mb-12">What people are saying.</h2>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-px bg-hairline">
          {[
            { q: "It feels less like skincare and more like a quiet pause.", n: "Ananya R." },
            { q: "Replaced three bottles on my shelf.", n: "Meera S." },
            { q: "Honest products. You can smell the difference.", n: "Kabir J." },
          ].map((r) => (
            <div key={r.n} className="bg-ink p-10">
              <p className="font-display text-2xl text-bone leading-snug">“{r.q}”</p>
              <p className="eyebrow mt-6">— {r.n}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-[1100px] px-6 lg:px-12 mt-32">
        <Reveal><p className="eyebrow mb-6">Product FAQ</p></Reveal>
        <Reveal delay={100}>
          <h2 className="font-display text-4xl md:text-5xl text-bone mb-12">Quietly answered.</h2>
        </Reveal>
        <div className="divide-y divide-hairline border-y border-hairline">
          {[
            { q: "Is it suitable for sensitive skin?", a: "Yes. Every Root formulation is screened for irritants and made without synthetic fragrance." },
            { q: "How long does a bottle last?", a: "With regular use, approximately six to eight weeks." },
            { q: "Can I use this during pregnancy?", a: "Most of our formulations are safe — please consult your physician for specific concerns." },
            { q: "How is it shipped?", a: "Glass bottles wrapped in recyclable kraft, dispatched within 48 hours of order." },
          ].map((f) => (
            <details key={f.q} className="group py-6">
              <summary className="flex justify-between items-center cursor-pointer list-none">
                <span className="font-display text-2xl text-bone">{f.q}</span>
                <span className="text-emerald text-2xl transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-4 text-bone/65 leading-[1.8] max-w-2xl">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Related */}
      <section className="mx-auto max-w-[1500px] px-6 lg:px-12 mt-32">
        <Reveal><p className="eyebrow mb-6">You may also like</p></Reveal>
        <div className="grid md:grid-cols-2 gap-10">
          {related.map((p) => (
            <ProductCard key={p.slug} product={p} large />
          ))}
        </div>
      </section>

      {recent.length > 0 && (
        <section className="mx-auto max-w-[1500px] px-6 lg:px-12 mt-32 mb-16">
          <p className="eyebrow mb-6">Recently viewed</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-10">
            {recent.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      )}

      {zoom && (
        <div
          role="dialog"
          aria-label="Image zoom"
          onClick={() => setZoom(false)}
          className="fixed inset-0 z-[80] bg-ink/95 flex items-center justify-center p-6 cursor-zoom-out animate-fade-in"
        >
          <img src={gallery[active]} alt={product.name} className="max-h-[90vh] max-w-[90vw] object-contain" />
        </div>
      )}
    </div>
  );
}
