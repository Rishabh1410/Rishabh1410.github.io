import { useState } from "react";
import { ASSETS } from "@/data/products";
import { resolveVideoSource } from "@/lib/videoUtils";

interface SmartVideoPlayerProps {
  src?: string | null;
  poster?: string | null;
  title?: string;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
  controls?: boolean;
  fallbackText?: string;
}

/**
 * Renders external embed links (YouTube, Vimeo, Cloudflare/Bunny Stream) as responsive iframes
 * and direct .mp4/.webm assets as HTML5 <video> with clean image poster fallback on error.
 */
export function SmartVideoPlayer({
  src,
  poster,
  title = "Root Video",
  className = "w-full h-full object-cover",
  autoplay = true,
  muted = true,
  loop = true,
  controls = false,
  fallbackText,
}: SmartVideoPlayerProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveVideoSource(src, { autoplay, muted, loop, controls });
  const posterSrc = poster || ASSETS.collection;

  if (!resolved || failed) {
    return (
      <div className="relative w-full h-full overflow-hidden">
        <img src={posterSrc} alt={title} className={className} />
        {fallbackText && (
          <div className="absolute inset-0 bg-ink/50 flex flex-col items-center justify-center p-6 text-center">
            <p className="font-display text-3xl text-bone mb-2">{title}</p>
            <p className="text-xs text-bone/70 max-w-md">{fallbackText}</p>
          </div>
        )}
      </div>
    );
  }

  if (resolved.kind === "embed") {
    return (
      <iframe
        key={resolved.src}
        src={resolved.src}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
        className="w-full h-full border-0"
      />
    );
  }

  return (
    <video
      key={resolved.src}
      src={resolved.src}
      poster={posterSrc}
      autoPlay={autoplay}
      loop={loop}
      muted={muted}
      controls={controls}
      playsInline
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
