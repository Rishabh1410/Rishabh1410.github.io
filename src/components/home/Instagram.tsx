import { useState, useEffect } from "react";
import { Reveal } from "@/components/site/Reveal";
import { ASSETS } from "@/data/products";
import { adminService } from "@/services/adminService";

const DEFAULT_INSTAGRAM_TILES = [
  { id: "1", imageUrl: ASSETS.glowFacePack, linkUrl: "https://instagram.com", caption: "" },
  { id: "2", imageUrl: ASSETS.glowDrops, linkUrl: "https://instagram.com", caption: "" },
  { id: "3", imageUrl: ASSETS.collection, linkUrl: "https://instagram.com", caption: "" },
  { id: "4", imageUrl: ASSETS.herbalShampoo, linkUrl: "https://instagram.com", caption: "" },
  { id: "5", imageUrl: ASSETS.collection, linkUrl: "https://instagram.com", caption: "" },
  { id: "6", imageUrl: ASSETS.glowFacePack, linkUrl: "https://instagram.com", caption: "" },
];

export function Instagram() {
  const [list, setList] = useState(DEFAULT_INSTAGRAM_TILES);
  const [instaUrl, setInstaUrl] = useState("https://instagram.com");

  useEffect(() => {
    const custom = adminService.getInstagramTiles();
    if (custom.length > 0) setList(custom);

    const contact = adminService.getContactSettings();
    if (contact?.instagramUrl) setInstaUrl(contact.instagramUrl);
  }, []);

  return (
    <section className="bg-warm text-ink py-28 lg:py-40">
      <div className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <div className="flex items-end justify-between mb-12 gap-6 flex-wrap">
          <div>
            <Reveal>
              <p className="eyebrow text-ink/55 mb-6">@trulyroot</p>
            </Reveal>
            <Reveal delay={100}>
              <h2 className="font-display text-5xl md:text-6xl leading-[1.04]">From the studio.</h2>
            </Reveal>
          </div>
          <Reveal delay={200}>
            <a
              href={instaUrl}
              target="_blank"
              rel="noreferrer"
              className="link-underline text-ink text-[11px] tracking-[0.24em] uppercase"
            >
              Follow on Instagram →
            </a>
          </Reveal>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {list.map((tile, i) => (
            <Reveal
              key={tile.id || i}
              delay={i * 60}
              className="aspect-square overflow-hidden bg-ink/5"
            >
              <a
                href={tile.linkUrl || "https://instagram.com"}
                target="_blank"
                rel="noreferrer"
                className="block w-full h-full"
              >
                <img
                  src={tile.imageUrl}
                  alt={tile.caption || ""}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-1000"
                />
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
