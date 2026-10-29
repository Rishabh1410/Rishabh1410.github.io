import { Reveal } from "@/components/site/Reveal";

export function HowToUse() {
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
            <Reveal>
              <p className="eyebrow text-ink/55 mb-6">How To Use</p>
            </Reveal>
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
