import { Link } from "@tanstack/react-router";
import { Reveal } from "@/components/site/Reveal";

export function Story() {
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
              We grew up among recipes that had no labels — oils warmed in the sun, clay sifted by
              hand, petals dried for the next monsoon. Root is built on those rituals, kept simple
              and made with care.
            </p>
            <p className="text-bone/55 mt-6 text-lg leading-[1.8] max-w-xl">
              Nothing is added that does not belong. Nothing is hidden behind a name you cannot
              pronounce.
            </p>
            <Link
              to="/about"
              className="link-underline mt-10 inline-block text-bone text-[11px] tracking-[0.24em] uppercase"
            >
              Read the full story →
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
