import { useState, useEffect } from "react";
import { Reveal } from "@/components/site/Reveal";
import { testimonials as defaultTestimonials } from "@/data/products";
import { adminService } from "@/services/adminService";

export function Testimonials() {
  const [i, setI] = useState(0);
  const [list, setList] = useState(defaultTestimonials);

  useEffect(() => {
    const published = adminService.getTestimonials().filter((t) => t.isPublished);
    if (published.length > 0) {
      setList(published);
    }
  }, []);

  const t = list[i] || list[0];

  if (!t) return null;

  return (
    <section className="bg-warm text-ink py-28 lg:py-40">
      <div className="mx-auto max-w-4xl px-6 text-center">
        <Reveal>
          <p className="eyebrow text-ink/55 mb-10">Said quietly</p>
        </Reveal>
        <Reveal delay={100}>
          <blockquote
            key={t.name}
            className="font-display text-3xl md:text-5xl leading-[1.18] italic animate-fade-in"
          >
            “{t.quote}”
          </blockquote>
        </Reveal>
        <Reveal delay={200}>
          <p className="mt-10 eyebrow text-ink/55">
            — {t.name}, {t.city}
          </p>
        </Reveal>
        <div className="mt-12 flex justify-center gap-2">
          {list.map((_, idx) => (
            <button
              key={idx}
              type="button"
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
