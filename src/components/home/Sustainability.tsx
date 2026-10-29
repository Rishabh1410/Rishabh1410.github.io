import { useState, useEffect } from "react";
import { Reveal } from "@/components/site/Reveal";
import { ASSETS } from "@/data/products";
import { HomepageMedia } from "@/types";
import { adminService, DEFAULT_HOMEPAGE_MEDIA } from "@/services/adminService";

export function Sustainability() {
  const [media, setMedia] = useState<HomepageMedia>(DEFAULT_HOMEPAGE_MEDIA);

  useEffect(() => {
    setMedia(adminService.getHomepageMedia());
  }, []);

  return (
    <section className="bg-ink py-28 lg:py-40">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12 grid lg:grid-cols-12 gap-12 items-center">
        <Reveal as="div" className="lg:col-span-6">
          <div className="relative w-full overflow-hidden">
            <img
              src={media.sustainabilityImageUrl || ASSETS.collection}
              alt="Root collection"
              loading="lazy"
              decoding="async"
              className="w-full h-auto"
            />
          </div>
        </Reveal>
        <div className="lg:col-span-5 lg:col-start-8">
          <Reveal>
            <p className="eyebrow mb-6">Sustainability</p>
          </Reveal>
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
