import { createFileRoute, Link } from "@tanstack/react-router";
import { products } from "@/data/products";
import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";
import { useState, useMemo } from "react";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search — Root" },
      { name: "description", content: "Search the Root collection." },
    ],
  }),
  component: Search,
});

function Search() {
  const [q, setQ] = useState("");
  const results = useMemo(
    () =>
      q.trim()
        ? products.filter((p) =>
            (p.name + " " + p.tagline + " " + p.ingredients.join(" ") + " " + p.short)
              .toLowerCase()
              .includes(q.trim().toLowerCase()),
          )
        : products,
    [q],
  );
  return (
    <div className="pt-32 pb-32">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-12">
        <Reveal><p className="eyebrow mb-6">Search</p></Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-6xl md:text-7xl text-bone leading-[1.02]">What are you looking for?</h1>
        </Reveal>
        <Reveal delay={200}>
          <div className="mt-12 border-b border-hairline pb-4 max-w-2xl">
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Try ‘glow’, ‘rose’, ‘shampoo’…"
              className="w-full bg-transparent text-bone text-2xl md:text-3xl font-display placeholder:text-bone/30 outline-none py-4"
            />
          </div>
        </Reveal>
      </header>
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        {results.length === 0 ? (
          <p className="text-bone/55">Nothing matched. <Link to="/shop" className="link-underline text-bone">View the full collection</Link>.</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
            {results.map((p) => <ProductCard key={p.slug} product={p} large />)}
          </div>
        )}
      </div>
    </div>
  );
}
