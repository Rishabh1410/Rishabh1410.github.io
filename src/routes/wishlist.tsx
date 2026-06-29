import { createFileRoute, Link } from "@tanstack/react-router";
import { products } from "@/data/products";
import { useWishlist } from "@/store/shop";
import { ProductCard } from "@/components/site/ProductCard";
import { LinkButton } from "@/components/site/Button";
import { Reveal } from "@/components/site/Reveal";

export const Route = createFileRoute("/wishlist")({
  head: () => ({
    meta: [
      { title: "Wishlist — Root" },
      { name: "description", content: "Your saved Root products." },
    ],
  }),
  component: WishlistPage,
});

function WishlistPage() {
  const items = useWishlist((s) => s.items);
  const saved = products.filter((p) => items.includes(p.slug));
  return (
    <div className="pt-32 pb-32">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-16">
        <Reveal><p className="eyebrow mb-6">Saved</p></Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-6xl md:text-7xl text-bone leading-[1.02]">Your wishlist.</h1>
        </Reveal>
      </header>
      {saved.length === 0 ? (
        <div className="text-center px-6">
          <p className="text-bone/55 mb-8">Nothing saved yet.</p>
          <LinkButton to="/shop" variant="ghost">Explore the Collection</LinkButton>
        </div>
      ) : (
        <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid md:grid-cols-2 lg:grid-cols-3 gap-10">
          {saved.map((p) => <ProductCard key={p.slug} product={p} large />)}
        </div>
      )}
      <div className="text-center mt-12">
        <Link to="/shop" className="link-underline text-bone/70 text-[11px] tracking-[0.24em] uppercase">← Continue exploring</Link>
      </div>
    </div>
  );
}
