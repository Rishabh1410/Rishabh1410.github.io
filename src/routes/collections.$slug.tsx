import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { products } from "@/data/products";
import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";

const meta: Record<string, { title: string; desc: string; slugs: string[] }> = {
  "glow-ritual": {
    title: "The Glow Ritual",
    desc: "A three-step return to radiance — pack, drops, repeat.",
    slugs: ["glow-face-pack", "glow-drops", "herbal-shampoo"],
  },
  "everyday-care": {
    title: "Everyday Care",
    desc: "The quiet basics, used often.",
    slugs: ["herbal-shampoo", "glow-drops"],
  },
  "monsoon-edit": {
    title: "Monsoon Edit",
    desc: "Cooling botanicals for warmer months.",
    slugs: ["glow-face-pack", "glow-drops", "herbal-shampoo"],
  },
};

export const Route = createFileRoute("/collections/$slug")({
  loader: ({ params }) => {
    const data = meta[params.slug];
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} — Root` },
          { name: "description", content: loaderData.desc },
          { property: "og:title", content: `${loaderData.title} — Root` },
          { property: "og:description", content: loaderData.desc },
        ]
      : [],
  }),
  notFoundComponent: () => (
    <div className="pt-40 text-center px-6">
      <h1 className="font-display text-5xl text-bone">Collection not found</h1>
      <Link to="/collections" className="link-underline mt-6 inline-block text-bone/70 text-[11px] tracking-[0.24em] uppercase">All collections</Link>
    </div>
  ),
  errorComponent: () => <div className="pt-40 text-center text-bone/60">Something went wrong.</div>,
  component: Collection,
});

function Collection() {
  const data = Route.useLoaderData();
  const items = data.slugs
    .map((s: string) => products.find((p) => p.slug === s))
    .filter(Boolean) as typeof products;
  return (
    <div className="pt-32 pb-32">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-20">
        <Reveal>
          <Link to="/collections" className="eyebrow text-bone/55 mb-6 inline-block hover:text-bone">← Collections</Link>
        </Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-6xl md:text-7xl text-bone leading-[1.04] max-w-3xl">{data.title}</h1>
        </Reveal>
        <Reveal delay={200}>
          <p className="text-bone/65 mt-6 max-w-xl leading-[1.8]">{data.desc}</p>
        </Reveal>
      </header>
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid md:grid-cols-2 lg:grid-cols-3 gap-10">
        {items.map((p, i) => (
          <Reveal key={p.slug} delay={i * 100}>
            <ProductCard product={p} large />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
