import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { ASSETS } from "@/data/products";
import { Reveal } from "@/components/site/Reveal";
import { LinkButton } from "@/components/site/Button";
import { HomepageMedia } from "@/types";
import { adminService, DEFAULT_HOMEPAGE_MEDIA } from "@/services/adminService";

export function Hero() {
  const [media, setMedia] = useState<HomepageMedia>(DEFAULT_HOMEPAGE_MEDIA);

  useEffect(() => {
    setMedia(adminService.getHomepageMedia());
  }, []);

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
              Pure.
              <br />
              Gentle.
              <br />
              <em className="not-italic text-emerald font-display">Honest.</em>
            </h1>
          </Reveal>
          <Reveal delay={300}>
            <p className="mt-10 max-w-md text-ink/70 text-lg leading-relaxed">
              Skincare returned to its roots. Cold-pressed, stone-ground and slowly infused — made
              by hand, in small batches.
            </p>
          </Reveal>
          <Reveal delay={420}>
            <div className="mt-10 flex flex-wrap gap-3">
              <LinkButton to="/shop" variant="warm">
                Shop the Collection
              </LinkButton>
              <Link
                to="/about"
                className="link-underline text-ink text-[11px] tracking-[0.24em] uppercase self-center px-4"
              >
                Discover our story →
              </Link>
            </div>
          </Reveal>
        </div>

        <div className="lg:col-span-6 order-1 lg:order-2 relative">
          <Reveal delay={200}>
            <div className="relative w-full overflow-hidden bg-charcoal">
              {media.heroType === "video" ? (
                <video
                  autoPlay
                  loop
                  muted
                  playsInline
                  poster={media.heroPosterUrl || ASSETS.collection}
                  className="w-full h-auto transition-transform duration-[2000ms] scale-[1.02] hover:scale-[1.05]"
                >
                  <source src={media.heroUrl} type="video/mp4" />
                </video>
              ) : (
                <img
                  src={media.heroUrl || ASSETS.glowFacePack}
                  alt="Root Glow Face Pack"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-auto transition-transform duration-[2000ms] scale-[1.02] hover:scale-[1.05]"
                />
              )}
            </div>
          </Reveal>
          {media.heroTitle && (
            <Reveal delay={500}>
              <div className="absolute -bottom-4 lg:-bottom-6 right-4 lg:right-6 bg-ink text-bone px-5 py-3 text-[10px] tracking-[0.24em] uppercase font-mono">
                {media.heroTitle}
              </div>
            </Reveal>
          )}
        </div>
      </div>

      <div className="absolute left-6 lg:left-12 bottom-6 hidden md:flex flex-col items-center gap-3 z-10">
        <span className="eyebrow text-ink/55 [writing-mode:vertical-rl] rotate-180">Scroll</span>
        <div className="relative h-16 w-px bg-ink/20 overflow-hidden">
          <span
            className="absolute inset-x-0 top-0 h-4 bg-ink"
            style={{ animation: "scroll-cue 2.4s ease-in-out infinite" }}
          />
        </div>
      </div>
    </section>
  );
}
