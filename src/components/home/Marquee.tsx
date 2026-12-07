import { useHomepageCopy } from "@/hooks/useCmsData";

export function Marquee() {
  const copy = useHomepageCopy();
  const items = copy.marqueeItems;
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
