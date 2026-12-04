import { GrowthRings } from "./Graphics";
import type { Video } from "@/lib/db";
import { embedSrc, videoSource } from "@/lib/video-source";

export function VideoPlayer({ video }: { video: Video }) {
  const source = videoSource(video);
  if (source.kind === "file") {
    return (
      <video
        controls
        playsInline
        preload="metadata"
        controlsList="nodownload"
        className="w-full aspect-video bg-ink"
        src={source.src}
      />
    );
  }
  const embed = embedSrc(source);
  if (embed) {
    return (
      <iframe
        src={embed}
        title={video.title}
        className="w-full aspect-video bg-ink"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }
  return (
    <div className="relative w-full aspect-video bg-forest text-cream overflow-hidden flex items-center justify-center">
      <GrowthRings className="absolute inset-0 h-full w-full opacity-20" />
      <p className="relative font-serif text-2xl italic">Video in preparazione</p>
    </div>
  );
}
