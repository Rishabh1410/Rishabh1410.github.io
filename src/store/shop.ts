import { create } from "zustand";
import { persist } from "zustand/middleware";

type CartItem = { slug: string; qty: number };

type CartState = {
  items: CartItem[];
  couponCode: string | null;
  shippingMethod: "standard" | "express";
  add: (slug: string, qty?: number) => void;
  remove: (slug: string) => void;
  setQty: (slug: string, qty: number) => void;
  setCouponCode: (code: string | null) => void;
  setShippingMethod: (method: "standard" | "express") => void;
  clear: () => void;
  setItems: (items: CartItem[]) => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: null,
      shippingMethod: "standard",
      add: (slug, qty = 1) =>
        set((s) => {
          const existing = s.items.find((i) => i.slug === slug);
          if (existing)
            return {
              items: s.items.map((i) => (i.slug === slug ? { ...i, qty: i.qty + qty } : i)),
            };
          return { items: [...s.items, { slug, qty }] };
        }),
      remove: (slug) => set((s) => ({ items: s.items.filter((i) => i.slug !== slug) })),
      setQty: (slug, qty) =>
        set((s) => ({
          items: s.items.map((i) => (i.slug === slug ? { ...i, qty } : i)).filter((i) => i.qty > 0),
        })),
      setCouponCode: (couponCode) => set({ couponCode }),
      setShippingMethod: (shippingMethod) => set({ shippingMethod }),
      clear: () => set({ items: [], couponCode: null }),
      setItems: (items) => set({ items }),
    }),
    { name: "root-cart" },
  ),
);

type WishlistState = {
  items: string[];
  toggle: (slug: string) => void;
  has: (slug: string) => boolean;
  setItems: (items: string[]) => void;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (slug) =>
        set((s) => ({
          items: s.items.includes(slug) ? s.items.filter((i) => i !== slug) : [...s.items, slug],
        })),
      has: (slug) => get().items.includes(slug),
      setItems: (items) => set({ items }),
    }),
    { name: "root-wishlist" },
  ),
);

type RecentState = {
  items: string[];
  push: (slug: string) => void;
};

export const useRecent = create<RecentState>()(
  persist(
    (set) => ({
      items: [],
      push: (slug) =>
        set((s) => ({
          items: [slug, ...s.items.filter((i) => i !== slug)].slice(0, 6),
        })),
    }),
    { name: "root-recent" },
  ),
);
