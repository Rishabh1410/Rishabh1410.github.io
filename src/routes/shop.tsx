import { createFileRoute, Link } from "@tanstack/react-router";
import { products } from "@/data/products";
import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";
import { useState } from "react";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop — Root · Truly Natural" },
      { name: "description", content: "The full Root collection — Glow Drops, Glow Face Pack and Herbal Shampoo. Handcrafted in small batches." },
      { property: "og:title", content: "Shop the Root Collection" },
      { property: "og:description", content: "Pure, gentle, honest skincare made by hand." },
    ],
  }),
  component: Shop,
});

function Shop() {
  const [filter, setFilter] = useState<"all" | "face" | "hair" | "body">("all");
  const filtered = filter === "all" ? products : products.filter((p) => p.category === filter);
  return (
    <div className="pt-32 pb-32">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-16">
        <Reveal><p className="eyebrow mb-6">The Collection</p></Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-6xl md:text-7xl lg:text-8xl text-bone leading-[1.02] max-w-3xl">
            Everything we make, made with care.
          </h1>
        </Reveal>
        <Reveal delay={200}>
          <div className="mt-12 flex gap-8 border-b border-hairline pb-4">
            {(["all", "face", "hair", "body"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`text-[11px] tracking-[0.24em] uppercase transition-colors ${
                  filter === f ? "text-bone" : "text-bone/40 hover:text-bone/70"
                }`}
              >
                {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
            <span className="ml-auto text-bone/40 text-[11px] tracking-[0.24em] uppercase">
              {filtered.length} {filtered.length === 1 ? "Item" : "Items"}
            </span>
          </div>
        </Reveal>
      </header>
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid md:grid-cols-2 lg:grid-cols-3 gap-10">
        {filtered.map((p, i) => (
          <Reveal key={p.slug} delay={i * 100}>
            <ProductCard product={p} large />
          </Reveal>
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="text-center text-bone/50 mt-20">Nothing in this category yet. <Link to="/shop" className="link-underline">View all</Link>.</p>
      )}
    </div>
  );
}
