# Root — Truly Natural · Luxury Skincare Experience

A cinematic, editorial site that feels like Aesop / Le Labo crossed with Apple's product storytelling — built around your real logo and real product photography. Since you declined the Shopify setup for now, cart / checkout / orders will be designed and wired as a fully interactive frontend experience (local state), ready to plug into Shopify later without redesign.

---

## Visual System

**Palette (dark-dominant, green as a whisper)**

- Matte Black `#0B0B0B` (primary surface)
- Charcoal `#161616` (cards, elevated)
- Warm White `#F4EFE6` (alt sections, hero backdrops echoing the Glow Face Pack photo)
- Deep Forest `#0F2E22` (accent surfaces)
- Emerald `#1F6B47` (single accent — lines, hovers, CTAs only)
- Bone text `#E9E4D8` on dark, Ink `#0B0B0B` on light

**Typography**

- Display: _Cormorant Garamond_ — large editorial headlines, generous leading
- UI / Body: _Inter Tight_ — quiet, modern, 16–18px, wide tracking on small caps
- Eyebrow labels: small-caps Inter Tight, +0.18em tracking

**Motion**

- Lenis-style smooth scroll
- Section reveal: fade + 24px rise, staggered
- Hero: subtle parallax on product image, slow ken-burns
- Hover: image cross-fade on product cards, underline wipe on links
- Page transitions: black curtain wipe between routes

**Logo handling**

- Use `root_logo_without_BG.png` as-is, with a one-time upscale pass for sharpness. No color, mark, or wordmark changes.

---

## Information Architecture (TanStack routes)

```
/                       Home (cinematic narrative)
/shop                   Shop grid + filters
/collections            Collections index
/collections/$slug      Collection detail
/product/$slug          Product detail (gallery, ingredients, FAQ, related)
/about                  Story, promise, process, philosophy
/ingredients            Ingredient library
/journal                Editorial (placeholder index)
/contact                Contact form, channels, map placeholder
/faq                    FAQ
/wishlist               Wishlist (local)
/cart                   Cart (local)
/checkout               Checkout (visual flow, disabled submit until Shopify)
/account                Account shell
/account/orders         Orders
/search                 Search results
/policies/return
/policies/refund
/policies/privacy
/policies/terms
/policies/product-care
/policies/shelf-life
/policies/disclaimer
/404                    Editorial not-found
```

Each route gets its own `head()` with unique title + description + og tags. `og:image` only on leaf routes.

---

## Homepage Flow (12 acts)

1. **Hero** — Full-bleed warm-white frame holding the Glow Face Pack hero shot; oversized serif headline split across three lines: _Pure. / Gentle. / Honest._ Tagline beneath in small-caps. Two CTAs: "Shop the Collection" (filled emerald-on-black) and "Discover Our Story" (ghost). Animated thin vertical scroll indicator.
2. **Brand Story** — Two-column editorial: left, a single quiet paragraph; right, the group product photo. No marketing fluff — short, human sentences.
3. **Featured Collection** — Three large product cards (Glow Drops, Glow Face Pack, Herbal Shampoo) using your real photos. Hover swaps to a darker macro crop, reveals Quick View + Wishlist icons.
4. **Ingredient Philosophy** — Horizontal scroll rail of nine ingredients (Coconut, Almond, Sesame, Black Seed, Calendula, Neem, Rose, Multani Mitti, Sandalwood). Each card: name in serif, purpose, benefits, traditional use. Visuals generated as moody botanical stills (charcoal background).
5. **Why Root** — Six quiet pillars in a 3×2 grid with hairline dividers, not icon clutter: 100% Natural · Handmade · Cruelty Free · Chemical Free · Small Batch · Every Skin Type.
6. **How To Use** — Three step cards per product type (Drops / Pack / Shampoo) with minimal line illustrations.
7. **Featured Film** — Cinematic 16:9 video section, muted autoplay loop, custom thin controls. Placeholder MP4 ready to swap. CTA: "Watch more on Instagram".
8. **Testimonials** — Editorial pull-quote carousel; large serif quote, customer name in small caps, soft fade between slides.
9. **Sustainability** — Split section: image left, four short commitments right (Reusable packaging, Handmade, Small batch, Nature first).
10. **Instagram** — 6-tile gallery laid out as an editorial mosaic (not a widget), Follow button.
11. **Newsletter** — Centered, one input, one button, one line of copy. Nothing else.
12. **Footer** — Four columns (Shop, About, Help, Connect), logo lockup, fine print, return to top.

---

## Product Detail Page

- Sticky left gallery: large image, three thumbnails, click-to-zoom modal with pan
- Right rail: name, tagline, price, size, quantity, Add to Bag, Add to Wishlist
- Tabs: Ingredients · Benefits · Directions · How To Use · Shelf Life
- Reviews block (static seed data)
- Related Products (2 cards)
- Recently Viewed (local storage)
- Product FAQ accordion

---

## About / Contact / Policies

- **About**: Our Story, Our Promise, Handmade Process (3-step visual), Natural Philosophy — copy kept short, emotional, derived from your brief (no invented claims).
- **Contact**: form (name, email, message), email + Instagram + phone links, styled map placeholder block.
- **Policies**: each policy is its own clean editorial page with a shared layout (table of contents left, content right). Copy seeded with sensible placeholders clearly marked for you to confirm.

---

## Commerce State (frontend only, for now)

- Wishlist + Cart + Recently Viewed in `localStorage` via small Zustand stores
- Checkout page renders the full visual flow (contact → shipping → payment) but the final submit is disabled with a quiet note: _"Checkout activates once payments are connected."_
- All product data lives in `src/data/products.ts` so swapping to Shopify later is a single integration point

When you're ready to take real orders, enable Shopify and we'll wire the same UI to live data.

---

## Technical Notes

- TanStack Start file-based routing, one route file per page above
- Uploaded images uploaded once via `lovable-assets` and referenced via `.asset.json` pointers
- Logo upscaled with a sharpening pass, kept as a single SVG-like asset usage
- Smooth scroll via Lenis, reveals via small IntersectionObserver hook (no heavy libs)
- Tailwind v4 tokens in `src/styles.css` for the palette + serif/sans families loaded via `<link>` in `__root.tsx`
- Strong SEO: per-route title/description/og, JSON-LD `Organization` on root and `Product` on product pages
- Fully responsive, mobile-first; hero rescales, nav collapses to a quiet drawer

---

## Out of scope this pass (call out for later)

- Real checkout, taxes, shipping (needs Shopify)
- Real customer accounts / order history (needs backend)
- Real review submission (display only for now)
- Real Instagram feed (curated static tiles styled to match)

Approve this and I'll build it end-to-end in one pass.
