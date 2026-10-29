import { Reveal } from "@/components/site/Reveal";
import { ingredients } from "@/data/products";

export function IngredientPhilosophy() {
  return (
    <section className="bg-warm text-ink py-28 lg:py-40 overflow-hidden">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <div className="grid lg:grid-cols-12 gap-10 mb-16">
          <div className="lg:col-span-5">
            <Reveal>
              <p className="eyebrow text-ink/55 mb-6">Ingredient Philosophy</p>
            </Reveal>
            <Reveal delay={120}>
              <h2 className="font-display text-5xl md:text-6xl leading-[1.04]">
                Names you know.
                <br />
                <em className="not-italic text-emerald">Recipes you remember.</em>
              </h2>
            </Reveal>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 self-end">
            <Reveal delay={220}>
              <p className="text-ink/70 leading-[1.8]">
                Every ingredient earns its place by tradition first, evidence second. We share each
                one — origin, purpose, the reason it is here.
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
                    <p className="text-bone/55 text-xs tracking-[0.18em] uppercase mt-2">
                      {ing.purpose}
                    </p>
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
