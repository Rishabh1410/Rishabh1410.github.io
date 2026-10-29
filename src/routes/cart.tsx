import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { shopService } from "@/services/shopService";
import { useCart, useWishlist } from "@/store/shop";
import { LinkButton } from "@/components/site/Button";
import { Reveal } from "@/components/site/Reveal";
import { useAuth } from "@/hooks/useAuth";
import { Product } from "@/types";
import { showToast } from "@/lib/toast";
import { STATES } from "@/lib/constants";
import {
  ShoppingBag,
  Trash2,
  Heart,
  ArrowRight,
  Tag,
  ChevronDown,
  MapPin,
  Loader2,
  Check,
  Percent,
  Info,
  Gift,
} from "lucide-react";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [{ title: "Cart — Root" }, { name: "description", content: "Your Root bag." }],
  }),
  component: CartPage,
});

interface Coupon {
  code: string;
  type: "percent" | "fixed" | "bogo" | "freeship";
  value: number;
  description: string;
}

const COUPONS: Record<string, Coupon> = {
  ROOT10: { code: "ROOT10", type: "percent", value: 10, description: "10% off your entire order" },
  PURE15: { code: "PURE15", type: "percent", value: 15, description: "15% off pure formulations" },
  GLOW25: {
    code: "GLOW25",
    type: "percent",
    value: 25,
    description: "Special 25% off festive glow rituals",
  },
  SAVINGS200: {
    code: "SAVINGS200",
    type: "fixed",
    value: 200,
    description: "Flat ₹200 off your order",
  },
  FREESHIP: {
    code: "FREESHIP",
    type: "freeship",
    value: 0,
    description: "Free standard shipping on any value",
  },
  BOGO: {
    code: "BOGO",
    type: "bogo",
    value: 0,
    description: "Buy 1 Get 1 Free (cheaper item is complementary)",
  },
};

function CartPage() {
  const items = useCart((s) => s.items);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const wishlistToggle = useWishlist((s) => s.toggle);
  const wishlistHas = useWishlist((s) => s.has);
  const { user } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Coupon, State & Shipping estimate states
  const [couponInput, setCouponInput] = useState("");
  const [activeCoupon, setActiveCoupon] = useState<Coupon | null>(null);
  const [selectedState, setSelectedState] = useState("MH");
  const [shippingMethod, setShippingMethod] = useState<"standard" | "express">("standard");
  const [isCalculating, setIsCalculating] = useState(false);

  useEffect(() => {
    shopService.getProducts().then((data) => {
      setProducts(data);
      setLoading(false);
    });
  }, []);

  const rows = useMemo(() => {
    return items
      .map((i) => {
        const product = products.find((p) => p.slug === i.slug);
        return { ...i, product };
      })
      .filter((r): r is { slug: string; qty: number; product: Product } => !!r.product);
  }, [items, products]);

  // Math Calculations
  const subtotal = useMemo(() => {
    return rows.reduce((sum, r) => sum + r.product.price * r.qty, 0);
  }, [rows]);

  const discountAmount = useMemo(() => {
    if (!activeCoupon || subtotal === 0) return 0;

    if (activeCoupon.type === "percent") {
      return Math.round(subtotal * (activeCoupon.value / 100));
    }
    if (activeCoupon.type === "fixed") {
      return Math.min(activeCoupon.value, subtotal);
    }
    if (activeCoupon.type === "freeship") {
      return 0; // Handled in shipping calculations
    }
    if (activeCoupon.type === "bogo") {
      // Collect all individual item prices
      const flatPrices: number[] = [];
      rows.forEach((r) => {
        for (let i = 0; i < r.qty; i++) {
          flatPrices.push(r.product.price);
        }
      });
      // Sort prices ascending
      flatPrices.sort((a, b) => a - b);
      // Buy 1 Get 1 means for every 2 items, the cheapest 1 is free.
      const freeCount = Math.floor(flatPrices.length / 2);
      const freeDiscount = flatPrices.slice(0, freeCount).reduce((sum, p) => sum + p, 0);
      return freeDiscount;
    }
    return 0;
  }, [activeCoupon, subtotal, rows]);

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);

  // Dynamic Free Shipping threshold: ₹1,500
  const freeShippingThreshold = 1500;
  const isFreeShippingMet =
    discountedSubtotal >= freeShippingThreshold || activeCoupon?.type === "freeship";
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - discountedSubtotal);

  const shippingCost = useMemo(() => {
    if (subtotal === 0) return 0;
    if (shippingMethod === "express") return 250;
    return isFreeShippingMet ? 0 : 99;
  }, [subtotal, shippingMethod, isFreeShippingMet]);

  // Tax Rate (18% GST on premium skincare in India)
  const gstRate = 0.18;
  const calculatedTax = useMemo(() => {
    return Math.round(discountedSubtotal * gstRate);
  }, [discountedSubtotal]);

  const finalTotal = discountedSubtotal + shippingCost + calculatedTax;

  // Quantity boundaries validation helper
  const handleQuantityChange = (slug: string, qtyInput: number, maxStock: number) => {
    const validQty = Math.max(1, Math.min(qtyInput, maxStock));
    setQty(slug, validQty);
    if (qtyInput > maxStock) {
      showToast.warning("Stock limit reached", `Only ${maxStock} items available in our reserve.`);
    }
  };

  // Move to wishlist handler
  const handleMoveToWishlist = (slug: string, productName: string) => {
    if (!wishlistHas(slug)) {
      wishlistToggle(slug);
    }
    remove(slug);
    showToast.success(
      "Moved to wishlist",
      `${productName} is saved in your curated ritual collection.`,
    );
  };

  // Coupon handling
  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const codeClean = couponInput.trim().toUpperCase();
    if (!codeClean) return;

    setIsCalculating(true);
    setTimeout(() => {
      if (codeClean in COUPONS) {
        setActiveCoupon(COUPONS[codeClean]);
        showToast.success("Coupon applied", `Discount applied: ${COUPONS[codeClean].description}`);
      } else {
        showToast.error("Invalid coupon code", "The code you entered is invalid or expired.");
      }
      setIsCalculating(false);
    }, 600);
  };

  const handleRemoveCoupon = () => {
    setActiveCoupon(null);
    setCouponInput("");
    showToast.info("Coupon removed", "Prices have reverted to original values.");
  };

  // State / Regional shipping recalibration trigger
  const handleStateChange = (stateCode: string) => {
    setSelectedState(stateCode);
    setIsCalculating(true);
    setTimeout(() => {
      setIsCalculating(false);
    }, 500);
  };

  if (loading) {
    return (
      <div className="pt-40 pb-40 text-center flex flex-col items-center justify-center min-h-[60vh] bg-ink">
        <Loader2 className="animate-spin text-bone/45 w-10 h-10 mb-4" />
        <p className="eyebrow animate-pulse">Reviewing formulation reserves...</p>
      </div>
    );
  }

  return (
    <div className="pt-32 pb-32 bg-ink min-h-screen">
      <header className="mx-auto max-w-[1500px] px-6 lg:px-12 mb-12">
        <Reveal>
          <p className="eyebrow mb-6">Shopping Bag</p>
        </Reveal>
        <Reveal delay={100}>
          <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4">
            <h1 className="font-display text-5xl md:text-6xl text-bone leading-[1.02]">
              A quiet edit.
            </h1>
            <p className="text-[10px] tracking-widest uppercase text-bone/40">
              {user ? (
                <span className="text-emerald/90 flex items-center gap-1.5 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald animate-pulse"></span>
                  Synced with Profile: {user.email}
                </span>
              ) : (
                <span className="text-bone/50">
                  Shopping as Guest —{" "}
                  <Link to="/account" className="link-underline font-medium text-bone">
                    Sign in
                  </Link>{" "}
                  to save across devices
                </span>
              )}
            </p>
          </div>
        </Reveal>
      </header>

      {rows.length === 0 ? (
        <div className="text-center px-6 py-20 max-w-lg mx-auto">
          <ShoppingBag className="w-12 h-12 text-bone/25 mx-auto mb-6 stroke-[1.2]" />
          <p className="text-bone/55 mb-8 italic">
            Your shopping bag is waiting for its selection of natural formulations.
          </p>
          <LinkButton to="/shop" variant="filled">
            Explore the Collection
          </LinkButton>
        </div>
      ) : (
        <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-16">
          {/* Cart Items Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Free Shipping Progress Indicator */}
            {!isFreeShippingMet && shippingMethod === "standard" && (
              <div className="bg-charcoal/50 border border-hairline p-5 text-xs text-bone/80 flex flex-col gap-3 animate-fade-in">
                <div className="flex justify-between items-baseline">
                  <p className="flex items-center gap-2">
                    <Gift className="w-4 h-4 text-emerald" />
                    <span>
                      Add{" "}
                      <strong className="text-bone font-medium">
                        ₹{amountToFreeShipping.toLocaleString("en-IN")}
                      </strong>{" "}
                      more for{" "}
                      <strong className="text-bone font-medium">Free Standard Shipping</strong>
                    </span>
                  </p>
                  <span className="text-[10px] uppercase tracking-wider text-bone/45">
                    {Math.round((discountedSubtotal / freeShippingThreshold) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-ink h-1.5 overflow-hidden border border-hairline">
                  <div
                    className="bg-emerald h-full transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.min(100, (discountedSubtotal / freeShippingThreshold) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {isFreeShippingMet && shippingMethod === "standard" && (
              <div className="bg-charcoal/60 border border-emerald/25 p-4 text-xs text-emerald/90 flex items-center gap-2 animate-fade-in">
                <Check className="w-4 h-4 text-emerald" />
                <span>
                  Complimentary standard shipping has been applied to this formulation edit.
                </span>
              </div>
            )}

            <div className="divide-y divide-hairline border-y border-hairline">
              {rows.map((r) => {
                const stockLimit = r.product.stock !== undefined ? r.product.stock : 20;
                return (
                  <div key={r.slug} className="py-8 flex flex-col md:flex-row gap-6 items-start">
                    {/* Image */}
                    <Link
                      to="/product/$slug"
                      params={{ slug: r.slug }}
                      className="w-24 h-28 bg-charcoal/60 border border-hairline overflow-hidden shrink-0 group"
                    >
                      <img
                        src={r.product.image}
                        alt={r.product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                    </Link>

                    {/* Details */}
                    <div className="flex-1 space-y-2 w-full">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <Link to="/product/$slug" params={{ slug: r.slug }}>
                            <h2 className="font-display text-xl md:text-2xl text-bone link-underline inline-block">
                              {r.product.name}
                            </h2>
                          </Link>
                          <p className="text-bone/55 text-xs italic mt-1">{r.product.tagline}</p>
                        </div>
                        <p className="text-bone font-display text-lg shrink-0">
                          ₹{(r.product.price * r.qty).toLocaleString("en-IN")}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[11px] text-bone/50 tracking-wider">
                        <span>SIZE: {r.product.size}</span>
                        <span>SKU: {r.product.sku || "N/A"}</span>
                        <span>STOCK: {stockLimit} available</span>
                      </div>

                      {/* Interactive Actions */}
                      <div className="pt-4 flex flex-wrap items-center justify-between gap-4">
                        {/* Elegant quantity editor with validation */}
                        <div className="flex items-center gap-3">
                          <label className="text-[10px] uppercase tracking-widest text-bone/45">
                            QTY:
                          </label>
                          <div className="flex items-center bg-charcoal border border-hairline">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(r.slug, r.qty - 1, stockLimit)}
                              className="w-8 h-8 text-bone/60 hover:text-bone hover:bg-ink/30 transition-colors flex items-center justify-center font-display text-sm"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              value={r.qty}
                              onChange={(e) =>
                                handleQuantityChange(
                                  r.slug,
                                  parseInt(e.target.value) || 1,
                                  stockLimit,
                                )
                              }
                              className="w-10 h-8 text-center bg-transparent text-bone font-medium border-x border-hairline text-xs focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              min="1"
                              max={stockLimit}
                            />
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(r.slug, r.qty + 1, stockLimit)}
                              className="w-8 h-8 text-bone/60 hover:text-bone hover:bg-ink/30 transition-colors flex items-center justify-center font-display text-sm"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => handleMoveToWishlist(r.slug, r.product.name)}
                            className="text-bone/50 hover:text-emerald text-[10px] tracking-[0.18em] uppercase flex items-center gap-1.5 transition-colors group"
                          >
                            <Heart className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                            Move to wishlist
                          </button>
                          <span className="text-bone/15 text-xs">|</span>
                          <button
                            type="button"
                            onClick={() => {
                              remove(r.slug);
                              showToast.success("Removed from bag", `${r.product.name} removed.`);
                            }}
                            className="text-bone/50 hover:text-red-400 text-[10px] tracking-[0.18em] uppercase flex items-center gap-1.5 transition-colors group"
                          >
                            <Trash2 className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick shopping callback */}
            <div className="flex justify-between items-center pt-2">
              <Link
                to="/shop"
                className="text-bone/55 hover:text-bone text-[11px] tracking-[0.2em] uppercase flex items-center gap-2 transition-colors"
              >
                <span>← Continue browsing collection</span>
              </Link>
            </div>
          </div>

          {/* Cart Summary Column */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start space-y-6">
            {/* Calculation and checkout card */}
            <div className="bg-charcoal p-8 border border-hairline relative overflow-hidden">
              {isCalculating && (
                <div className="absolute inset-0 bg-charcoal/70 backdrop-blur-[1px] flex items-center justify-center z-20 animate-fade-in">
                  <div className="text-center flex flex-col items-center">
                    <Loader2 className="animate-spin text-bone w-8 h-8 mb-2" />
                    <p className="text-[10px] tracking-widest uppercase text-bone/60">
                      Recalculating...
                    </p>
                  </div>
                </div>
              )}

              <p className="eyebrow mb-6">Bag Summary</p>

              <div className="space-y-3">
                <Row label="Original Subtotal" value={`₹${subtotal.toLocaleString("en-IN")}`} />

                {/* Coupon breakdown row */}
                {activeCoupon && (
                  <div className="flex justify-between items-center text-xs text-emerald py-1">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Tag className="w-3 h-3" />
                      COUPON ({activeCoupon.code})
                    </span>
                    <span className="font-semibold">
                      - ₹{discountAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                <div className="hairline my-2" />

                <Row
                  label="Discounted Subtotal"
                  value={`₹${discountedSubtotal.toLocaleString("en-IN")}`}
                />

                {/* Shipping Estimate Selector */}
                <div className="pt-2 pb-1">
                  <div className="flex justify-between items-center text-xs text-bone/70 mb-2">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Shipping Zone
                    </span>
                    <select
                      value={selectedState}
                      onChange={(e) => handleStateChange(e.target.value)}
                      className="bg-ink border border-hairline text-bone text-xs px-2 py-1 focus:outline-none rounded cursor-pointer"
                    >
                      {STATES.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} (18% GST)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-2 justify-between items-center bg-ink/40 p-2 border border-hairline text-[11px]">
                    <label className="flex items-center gap-1.5 cursor-pointer text-bone/80">
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingMethod === "standard"}
                        onChange={() => setShippingMethod("standard")}
                        className="accent-bone"
                      />
                      Standard {isFreeShippingMet ? "(Free)" : "(₹99)"}
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-bone/80">
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingMethod === "express"}
                        onChange={() => setShippingMethod("express")}
                        className="accent-bone"
                      />
                      Express (₹250)
                    </label>
                  </div>
                </div>

                <Row
                  label={`Shipping (${shippingMethod === "express" ? "Express" : "Standard"})`}
                  value={shippingCost === 0 ? "Complimentary" : `₹${shippingCost}`}
                  className={shippingCost === 0 ? "text-emerald font-medium" : ""}
                />

                <Row
                  label="Estimated GST (18%)"
                  value={`₹${calculatedTax.toLocaleString("en-IN")}`}
                  subtitle="Calculated for premium personal care"
                />

                <div className="hairline my-4" />

                <Row label="Total" value={`₹${finalTotal.toLocaleString("en-IN")}`} bold />
              </div>

              {/* Coupon Form Input */}
              <div className="mt-8 border-t border-hairline pt-6">
                {!activeCoupon ? (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-bone/35 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="COUPON CODE"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        className="w-full bg-ink border border-hairline text-bone text-[11px] tracking-wider uppercase pl-9 pr-3 py-2.5 focus:outline-none focus:border-bone/50 placeholder:text-bone/25"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 border border-bone/60 hover:bg-bone hover:text-charcoal text-bone text-[10px] font-medium uppercase tracking-widest transition-all duration-300"
                    >
                      Apply
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between bg-emerald/10 border border-emerald/25 px-3 py-2.5 rounded text-xs text-emerald">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Check className="w-4 h-4 text-emerald" />
                      Active: {activeCoupon.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-emerald hover:text-emerald/70 font-semibold uppercase tracking-wider text-[10px]"
                    >
                      Remove
                    </button>
                  </div>
                )}

                {/* Available Coupons Hint Box */}
                {!activeCoupon && (
                  <div className="mt-4 bg-ink/30 border border-hairline p-3 text-[10px] space-y-1.5 text-bone/60">
                    <p className="font-semibold text-bone/80 flex items-center gap-1">
                      <Percent className="w-3 h-3 text-emerald" />
                      Available Ritual Discounts:
                    </p>
                    <ul className="space-y-1 divide-y divide-hairline/30">
                      <li className="pt-1 flex justify-between">
                        <strong>PURE15</strong> <span>15% Off (Any Order)</span>
                      </li>
                      <li className="pt-1 flex justify-between">
                        <strong>BOGO</strong>{" "}
                        <span>Buy 1 Get 1 Free (Lowest item complimentary)</span>
                      </li>
                      <li className="pt-1 flex justify-between">
                        <strong>SAVINGS200</strong> <span>₹200 Off (Flat discount)</span>
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <LinkButton to="/checkout" variant="filled" className="w-full mt-8 py-4 text-xs">
                Proceed to Checkout
              </LinkButton>
            </div>

            {/* Informational reassurance notice */}
            <div className="bg-charcoal/40 p-6 border border-hairline text-[11px] text-bone/55 leading-relaxed space-y-2">
              <p className="flex items-center gap-2 text-bone/70 uppercase tracking-widest text-[9px] font-medium">
                <Info className="w-3.5 h-3.5 text-bone/45" />
                Sincere Guarantee
              </p>
              <p>
                Root formulations are handcrafted in micro-batches using pure, bio-active
                botanicals. Because we do not use artificial preservatives, shelf life is curated
                for honest effectiveness.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

interface RowProps {
  label: string;
  value: string;
  subtitle?: string;
  bold?: boolean;
  className?: string;
}

function Row({ label, value, subtitle, bold, className = "" }: RowProps) {
  return (
    <div className={`flex justify-between py-1.5 items-baseline ${className}`}>
      <div className="flex flex-col">
        <span className={bold ? "text-bone font-display text-2xl" : "text-bone/75 text-xs"}>
          {label}
        </span>
        {subtitle && <span className="text-[9px] text-bone/35 tracking-wide">{subtitle}</span>}
      </div>
      <span className={bold ? "text-bone font-display text-2xl" : "text-bone font-medium text-xs"}>
        {value}
      </span>
    </div>
  );
}
