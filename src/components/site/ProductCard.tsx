import { Link } from "@tanstack/react-router";
import type { Product } from "@/data/products";
import { useWishlist } from "@/store/shop";

export function ProductCard({ product, large = false }: { product: Product; large?: boolean }) {
  const has = useWishlist((s) => s.items.includes(product.slug));
  const toggle = useWishlist((s) => s.toggle);

  return (
    <div className="group">
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="block relative overflow-hidden bg-warm"
        style={{ aspectRatio: large ? "4 / 5" : "3 / 4" }}
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            if (!target.src.includes("unsplash.com")) {
              target.src =
                product.category === "hair"
                  ? "https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=800&q=80"
                  : "https://images.unsplash.com/photo-1608248597359-54316d99e525?auto=format&fit=crop&w=800&q=80";
            }
          }}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-105"
        />
        {product.altImage && (
          <img
            src={product.altImage}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (!target.src.includes("unsplash.com")) {
                target.src =
                  "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80";
              }
            }}
            className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-700"
          />
        )}
        <button
          aria-label="Add to wishlist"
          onClick={(e) => {
            e.preventDefault();
            toggle(product.slug);
          }}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-ink/40 backdrop-blur-sm flex items-center justify-center text-bone hover:bg-ink/70 transition-colors"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill={has ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={1.4}
          >
            <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" />
          </svg>
        </button>
        <span className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-ink/70 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-500">
          <span className="bg-warm/80 px-3 py-1.5 backdrop-blur-sm">Quick view</span>
        </span>
      </Link>
      <div className="pt-5 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-xl text-bone">{product.name}</h3>
          <p className="text-bone/55 text-sm mt-1">{product.tagline}</p>
        </div>
        <p className="text-bone/80 text-sm whitespace-nowrap mt-1">
          ₹{product.price.toLocaleString("en-IN")}
        </p>
      </div>
    </div>
  );
}
