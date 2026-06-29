import { createFileRoute, Link } from "@tanstack/react-router";
import { ASSETS, products, ingredients, testimonials } from "@/data/products";
import { Reveal } from "@/components/site/Reveal";
import { ProductCard } from "@/components/site/ProductCard";
import { LinkButton } from "@/components/site/Button";
import { useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Root — Truly Natural · Pure. Gentle. Honest." },
      {
        name: "description",
        content:
          "Handcrafted natural skincare made in small batches. Discover Glow Drops, Glow Face Pack and Herbal Shampoo — Pure. Gentle. Honest.",
      },
      { property: "og:title", content: "Root — Truly Natural" },
      { property: "og:description", content: "Pure. Gentle. Honest. Handcrafted natural skincare." },
      { property: "og:image", content: ASSETS.collection },
      { property: "twitter:image", content: ASSETS.collection },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <>
      <Hero />
      <Marquee />
      <Story />
      <Featured />
      <IngredientPhilosophy />
      <WhyRoot />
      <HowToUse />
      <Film />
      <Testimonials />
      <Sustainability />
      <Instagram />
      <Newsletter />
    </>
  );
}

/* ---------------------------------------------------------------- */

function Hero() {
  return (
    <section className="relative min-h-[100svh] bg-warm overflow-hidden flex items-end pt-32 pb-16 lg:pb-24">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.06)_100%)]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1500px] w-full px-6 lg:px-12 grid lg:grid-cols-12 gap-10 items-end">
        <div className="lg:col-span-6 order-2 lg:order-1">
          <Reveal>
            <p className="eyebrow text-ink/55 mb-8">Est. India · Truly Natural</p>
          </Reveal>
          <Reveal delay={120}>
            <h1 className="font-display text-ink text-[18vw] sm:text-[14vw] lg:text-[9.5vw] leading-[0.92] tracking-[-0.02em]">
              Pure.<br />Gentle.<br /><em className="not-italic text-emerald font-display">Honest.</em>
            </h1>
          </Reveal>
          <Reveal delay={300}>
            <p className="mt-10 max-w-md text-ink/70 text-lg leading-relaxed">
              Skincare returned to its roots. Cold-pressed, stone-ground and slowly infused — made by hand, in small batches.
            </p>
          </Reveal>
          <Reveal delay={420}>
            <div className="mt-10 flex flex-wrap gap-3">
              <LinkButton to="/shop" variant="warm">Shop the Collection</LinkButton>
              <Link to="/about" className="link-underline text-ink text-[11px] tracking-[0.24em] uppercase self-center px-4">
                Discover our story →
              </Link>
            </div>
          </Reveal>
        </div>

        <div className="lg:col-span-6 order-1 lg:order-2 relative">
          <Reveal delay={200}>
            <div className="relative aspect-[4/5] lg:aspect-[5/6] overflow-hidden">
              <img
                src={ASSETS.glowFacePack}
                alt="Root Glow Face Pack"
                className="w-full h-full object-cover scale-[1.02] hover:scale-[1.05] transition-transform duration-[2000ms]"
              />
            </div>
          </Reveal>
          <Reveal delay={500}>
            <div className="absolute -bottom-4 lg:-bottom-6 right-4 lg:right-6 bg-ink text-bone px-5 py-3 text-[10px] tracking-[0.24em] uppercase">
              The Glow Ritual
            </div>
          </Reveal>
        </div>
      </div>

      <div className="absolute left-6 lg:left-12 bottom-6 hidden md:flex flex-col items-center gap-3 z-10">
        <span className="eyebrow text-ink/55 [writing-mode:vertical-rl] rotate-180">Scroll</span>
        <div className="relative h-16 w-px bg-ink/20 overflow-hidden">
          <span className="absolute inset-x-0 top-0 h-4 bg-ink" style={{ animation: "scroll-cue 2.4s ease-in-out infinite" }} />
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  const items = ["Handcrafted", "Small Batch", "Cruelty Free", "Cold Pressed", "Chemical Free", "Made in India"];
  const all = [...items, ...items, ...items];
  return (
    <section className="bg-ink border-y border-hairline py-8 overflow-hidden">
      <div className="flex marquee gap-16 whitespace-nowrap">
        {all.map((t, i) => (
          <span key={i} className="font-display text-3xl text-bone/40 italic">{t} <span className="not-italic text-emerald mx-8">✦</span></span>
        ))}
      </div>
    </section>
  );
}

function Story() {
  return (
    <section className="bg-ink py-28 lg:py-40">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-12 lg:gap-20 items-center">
        <div className="lg:col-span-5">
          <Reveal>
            <p className="eyebrow mb-6">The Brand</p>
            <h2 className="font-display text-5xl md:text-6xl text-bone leading-[1.04]">
              Skincare should return to its <em className="text-emerald not-italic">roots.</em>
            </h2>
          </Reveal>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <Reveal delay={120}>
            <p className="text-bone/75 text-lg leading-[1.8] max-w-xl">
              We grew up among recipes that had no labels — oils warmed in the sun, clay sifted by hand, petals dried for the next monsoon. Root is built on those rituals, kept simple and made with care.
            </p>
            <p className="text-bone/55 mt-6 text-lg leading-[1.8] max-w-xl">
              Nothing is added that does not belong. Nothing is hidden behind a name you cannot pronounce.
            </p>
            <Link to="/about" className="link-underline mt-10 inline-block text-bone text-[11px] tracking-[0.24em] uppercase">
              Read the full story →
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Featured() {
  return (
    <section className="bg-ink pb-32">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <div className="flex items-end justify-between mb-16 gap-6 flex-wrap">
          <div>
            <Reveal><p className="eyebrow mb-5">The Collection</p></Reveal>
            <Reveal delay={100}>
              <h2 className="font-display text-5xl md:text-6xl text-bone leading-[1.04] max-w-2xl">
                Three quiet rituals.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={200}>
            <Link to="/shop" className="link-underline text-bone text-[11px] tracking-[0.24em] uppercase">
              View all →
            </Link>
          </Reveal>
        </div>
        <div className="grid md:grid-cols-3 gap-8 lg:gap-10">
          {products.map((p, i) => (
            <Reveal key={p.slug} delay={i * 120}>
              <ProductCard product={p} large />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function IngredientPhilosophy() {
  return (
    <section className="bg-warm text-ink py-28 lg:py-40 overflow-hidden">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <div className="grid lg:grid-cols-12 gap-10 mb-16">
          <div className="lg:col-span-5">
            <Reveal><p className="eyebrow text-ink/55 mb-6">Ingredient Philosophy</p></Reveal>
            <Reveal delay={120}>
              <h2 className="font-display text-5xl md:text-6xl leading-[1.04]">
                Names you know.<br />
                <em className="not-italic text-emerald">Recipes you remember.</em>
              </h2>
            </Reveal>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 self-end">
            <Reveal delay={220}>
              <p className="text-ink/70 leading-[1.8]">
                Every ingredient earns its place by tradition first, evidence second. We share each one — origin, purpose, the reason it is here.
              </p>
            </Reveal>
          </div>
        </div>
      </div>

      <div className="relative">
        <div className="overflow-x-auto no-scrollbar -mx-6 lg:-mx-12 px-6 lg:px-12">
          <div className="flex gap-6 min-w-min pb-2">
            {ingredients.map((ing, i) => (
              <Reveal key={ing.name} delay={i * 60}>
                <article className="w-[280px] md:w-[320px] shrink-0 bg-ink text-bone p-8 aspect-[3/4] flex flex-col justify-between">
                  <div>
                    <span className="eyebrow text-emerald">0{i + 1}</span>
                    <h3 className="font-display text-3xl mt-6 leading-tight">{ing.name}</h3>
                    <p className="text-bone/55 text-xs tracking-[0.18em] uppercase mt-2">{ing.purpose}</p>
                  </div>
                  <div>
                    <p className="text-bone/70 text-sm leading-[1.7]">{ing.use}</p>
                    <div className="hairline my-5" />
                    <p className="text-bone text-sm">{ing.benefit}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function WhyRoot() {
  const pillars = [
    { n: "01", t: "100% Natural", d: "No synthetics, no fillers — only what the earth offers." },
    { n: "02", t: "Handmade", d: "Stirred, poured and labelled by hand in small batches." },
    { n: "03", t: "Cruelty Free", d: "Never tested on animals. Loved by ours." },
    { n: "04", t: "Chemical Free", d: "No parabens, sulphates, silicones or hidden fragrance." },
    { n: "05", t: "Small Batch", d: "Made in limited quantities to stay fresh and honest." },
    { n: "06", t: "Every Skin Type", d: "Quiet formulations that respect every skin." },
  ];
  return (
    <section className="bg-ink py-28 lg:py-40">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <Reveal>
          <p className="eyebrow mb-6">Why Root</p>
        </Reveal>
        <Reveal delay={100}>
          <h2 className="font-display text-5xl md:text-6xl text-bone leading-[1.04] max-w-3xl mb-20">
            Six promises, kept quietly.
          </h2>
        </Reveal>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 border-t border-hairline">
          {pillars.map((p, i) => (
            <Reveal key={p.n} delay={i * 70}>
              <div className="border-b border-hairline md:border-r p-10 lg:p-12 h-full group hover:bg-charcoal/40 transition-colors duration-700">
                <div className="flex items-baseline justify-between mb-8">
                  <span className="font-display text-2xl text-emerald">{p.n}</span>
                  <span className="h-px w-8 bg-bone/20 group-hover:w-16 group-hover:bg-emerald transition-all duration-700" />
                </div>
                <h3 className="font-display text-3xl text-bone mb-3">{p.t}</h3>
                <p className="text-bone/60 text-sm leading-[1.8]">{p.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowToUse() {
  const steps = [
    { n: "I", t: "Cleanse", d: "Wash with lukewarm water. Pat — never rub." },
    { n: "II", t: "Prepare", d: "Mix the Glow Face Pack with rose water once a week." },
    { n: "III", t: "Treat", d: "Press three to four Glow Drops into damp skin." },
    { n: "IV", t: "Wash", d: "Use Herbal Shampoo two to three times a week." },
  ];
  return (
    <section className="bg-warm text-ink py-28 lg:py-40">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <div className="flex items-end justify-between mb-16 gap-6 flex-wrap">
          <div>
            <Reveal><p className="eyebrow text-ink/55 mb-6">How To Use</p></Reveal>
            <Reveal delay={100}>
              <h2 className="font-display text-5xl md:text-6xl leading-[1.04] max-w-2xl">
                A slow, simple ritual.
              </h2>
            </Reveal>
          </div>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-ink/10">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 90}>
              <div className="bg-warm p-10 lg:p-12 h-full">
                <p className="font-display italic text-emerald text-4xl mb-12">{s.n}</p>
                <h3 className="font-display text-2xl mb-3">{s.t}</h3>
                <p className="text-ink/65 text-sm leading-[1.8]">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Film() {
  return (
    <section className="bg-ink py-28 lg:py-40">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <div className="grid lg:grid-cols-12 gap-10 mb-14">
          <div className="lg:col-span-6">
            <Reveal><p className="eyebrow mb-6">Film</p></Reveal>
            <Reveal delay={100}>
              <h2 className="font-display text-5xl md:text-6xl text-bone leading-[1.04]">
                The ritual, slowly.
              </h2>
            </Reveal>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 self-end">
            <Reveal delay={200}>
              <p className="text-bone/65 leading-[1.8]">
                Texture, application, ingredient, light. A quiet film made in the same studio our products are.
              </p>
            </Reveal>
          </div>
        </div>
        <Reveal delay={150}>
          <FilmPlayer />
        </Reveal>
        <div className="mt-10 text-center">
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
            className="link-underline inline-block text-bone text-[11px] tracking-[0.24em] uppercase"
          >
            Watch more on Instagram →
          </a>
        </div>
      </div>
    </section>
  );
}

function FilmPlayer() {
  const [muted, setMuted] = useState(true);
  return (
    <div className="relative aspect-[16/9] bg-charcoal overflow-hidden group">
      <video
        autoPlay
        loop
        muted={muted}
        playsInline
        poster={ASSETS.collection}
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src="https://cdn.coverr.co/videos/coverr-natural-skincare-oils-being-poured-4396/1080p.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent pointer-events-none" />
      <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between">
        <p className="font-display text-bone text-2xl italic">Glow Drops · 03:12</p>
        <button
          onClick={() => setMuted((m) => !m)}
          className="text-bone text-[10px] tracking-[0.24em] uppercase border border-bone/40 px-4 py-2 hover:bg-bone/10 transition-colors"
        >
          {muted ? "Sound on" : "Sound off"}
        </button>
      </div>
    </div>
  );
}

function Testimonials() {
  const [i, setI] = useState(0);
  const t = testimonials[i];
  return (
    <section className="bg-warm text-ink py-28 lg:py-40">
      <div className="mx-auto max-w-4xl px-6 text-center">
        <Reveal><p className="eyebrow text-ink/55 mb-10">Said quietly</p></Reveal>
        <Reveal delay={100}>
          <blockquote key={t.name} className="font-display text-3xl md:text-5xl leading-[1.18] italic animate-fade-in">
            “{t.quote}”
          </blockquote>
        </Reveal>
        <Reveal delay={200}>
          <p className="mt-10 eyebrow text-ink/55">— {t.name}, {t.city}</p>
        </Reveal>
        <div className="mt-12 flex justify-center gap-2">
          {testimonials.map((_, idx) => (
            <button
              key={idx}
              aria-label={`Testimonial ${idx + 1}`}
              onClick={() => setI(idx)}
              className={`h-px transition-all duration-500 ${idx === i ? "w-12 bg-ink" : "w-6 bg-ink/30"}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function Sustainability() {
  return (
    <section className="bg-ink py-28 lg:py-40">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-12 items-center">
        <Reveal as="div" className="lg:col-span-6">
          <div className="relative aspect-[4/5] overflow-hidden">
            <img src={ASSETS.collection} alt="Root collection" className="absolute inset-0 w-full h-full object-cover" />
          </div>
        </Reveal>
        <div className="lg:col-span-5 lg:col-start-8">
          <Reveal><p className="eyebrow mb-6">Sustainability</p></Reveal>
          <Reveal delay={100}>
            <h2 className="font-display text-5xl md:text-6xl text-bone leading-[1.04] mb-10">
              Made with intention.
            </h2>
          </Reveal>
          <Reveal delay={200}>
            <ul className="divide-y divide-hairline">
              {[
                ["Reusable packaging", "Glass and amber bottles meant to be refilled."],
                ["Handmade", "Mixed, poured and labelled by hand."],
                ["Small batch", "Made fresh, every few weeks."],
                ["Nature first", "Botanicals sourced from farms we know."],
              ].map(([t, d]) => (
                <li key={t} className="py-6 flex items-start justify-between gap-8">
                  <div>
                    <p className="font-display text-2xl text-bone">{t}</p>
                    <p className="text-bone/55 mt-1 text-sm">{d}</p>
                  </div>
                  <span className="text-emerald font-display text-3xl">✦</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Instagram() {
  const tiles = [
    ASSETS.glowFacePack,
    ASSETS.glowDrops,
    ASSETS.collection,
    ASSETS.herbalShampoo,
    ASSETS.collection,
    ASSETS.glowFacePack,
  ];
  return (
    <section className="bg-warm text-ink py-28 lg:py-40">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <div className="flex items-end justify-between mb-12 gap-6 flex-wrap">
          <div>
            <Reveal><p className="eyebrow text-ink/55 mb-6">@trulyroot</p></Reveal>
            <Reveal delay={100}>
              <h2 className="font-display text-5xl md:text-6xl leading-[1.04]">From the studio.</h2>
            </Reveal>
          </div>
          <Reveal delay={200}>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="link-underline text-ink text-[11px] tracking-[0.24em] uppercase">
              Follow on Instagram →
            </a>
          </Reveal>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {tiles.map((src, i) => (
            <Reveal key={i} delay={i * 60} className="aspect-square overflow-hidden bg-ink/5">
              <img src={src} alt="" className="w-full h-full object-cover hover:scale-105 transition-transform duration-1000" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Newsletter() {
  return (
    <section className="bg-ink py-28 lg:py-40">
      <div className="mx-auto max-w-2xl px-6 text-center">
        <Reveal><p className="eyebrow mb-6">Slow Letter</p></Reveal>
        <Reveal delay={100}>
          <h2 className="font-display text-5xl md:text-6xl text-bone leading-[1.04]">
            Occasional notes.<br /><em className="text-emerald not-italic">Never noise.</em>
          </h2>
        </Reveal>
        <Reveal delay={200}>
          <form
            onSubmit={(e) => { e.preventDefault(); }}
            className="mt-12 flex flex-col sm:flex-row gap-2 border-b border-hairline pb-2"
          >
            <input
              type="email"
              required
              placeholder="Your email"
              className="flex-1 bg-transparent text-bone placeholder:text-bone/40 outline-none py-3 px-2"
            />
            <button className="text-bone text-[11px] tracking-[0.24em] uppercase px-6 hover:text-emerald transition-colors">
              Subscribe →
            </button>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
