export function Marquee() {
  const items = [
    "Handcrafted",
    "Small Batch",
    "Cruelty Free",
    "Cold Pressed",
    "Chemical Free",
    "Made in India",
  ];
  const all = [...items, ...items, ...items];
  return (
    <section className="bg-ink border-y border-hairline py-8 overflow-hidden">
      <div className="flex marquee gap-16 whitespace-nowrap">
        {all.map((t, i) => (
          <span key={i} className="font-display text-3xl text-bone/40 italic">
            {t} <span className="not-italic text-emerald mx-8">✦</span>
          </span>
        ))}
      </div>
    </section>
  );
}
