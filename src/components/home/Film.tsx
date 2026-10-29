import { useState, useEffect } from "react";
import { Reveal } from "@/components/site/Reveal";
import { ASSETS } from "@/data/products";
import { FeaturedReel } from "@/types";
import { adminService, DEFAULT_REEL } from "@/services/adminService";

export function Film() {
  return (
    <section className="bg-ink py-28 lg:py-40">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <div className="grid lg:grid-cols-12 gap-10 mb-14">
          <div className="lg:col-span-6">
            <Reveal>
              <p className="eyebrow mb-6">Film</p>
            </Reveal>
            <Reveal delay={100}>
              <h2 className="font-display text-5xl md:text-6xl text-bone leading-[1.04]">
                The ritual, slowly.
              </h2>
            </Reveal>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 self-end">
            <Reveal delay={200}>
              <p className="text-bone/65 leading-[1.8]">
                Texture, application, ingredient, light. A quiet film made in the same studio our
                products are.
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

export function FilmPlayer() {
  const [muted, setMuted] = useState(true);
  const [reel, setReel] = useState<FeaturedReel>(DEFAULT_REEL);

  useEffect(() => {
    setReel(adminService.getFeaturedReel());
  }, []);

  return (
    <div className="relative aspect-[16/9] bg-charcoal overflow-hidden group">
      <video
        key={reel.videoUrl}
        autoPlay
        loop
        muted={muted}
        playsInline
        poster={reel.posterUrl || ASSETS.collection}
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source
          src={
            reel.videoUrl ||
            "https://cdn.coverr.co/videos/coverr-natural-skincare-oils-being-poured-4396/1080p.mp4"
          }
          type="video/mp4"
        />
      </video>
      <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent pointer-events-none" />
      <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between">
        <p className="font-display text-bone text-2xl italic">
          {reel.title || "Glow Drops"} · {reel.duration || "03:12"}
        </p>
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
