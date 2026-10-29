import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Reveal } from "@/components/site/Reveal";
import { ProductCard } from "@/components/site/ProductCard";
import { shopService } from "@/services/shopService";
import { Product } from "@/types";

export function Featured() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);

  useEffect(() => {
    shopService.getProducts().then((all) => {
      const featured = all.filter((p) => p.isFeatured);
      setFeaturedProducts(featured.length > 0 ? featured.slice(0, 3) : all.slice(0, 3));
    });
  }, []);

  return (
    <section className="bg-ink pb-32">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <div className="flex items-end justify-between mb-16 gap-6 flex-wrap">
          <div>
            <Reveal>
              <p className="eyebrow mb-5">The Collection</p>
            </Reveal>
            <Reveal delay={100}>
              <h2 className="font-display text-5xl md:text-6xl text-bone leading-[1.04] max-w-2xl">
                Three quiet rituals.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={200}>
            <Link
              to="/shop"
              className="link-underline text-bone text-[11px] tracking-[0.24em] uppercase"
            >
              View all →
            </Link>
          </Reveal>
        </div>
        <div className="grid md:grid-cols-3 gap-8 lg:gap-10">
          {featuredProducts.map((p, i) => (
            <Reveal key={p.slug} delay={i * 120}>
              <ProductCard product={p} large />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
