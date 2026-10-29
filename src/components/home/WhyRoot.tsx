import { Reveal } from "@/components/site/Reveal";

export function WhyRoot() {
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
