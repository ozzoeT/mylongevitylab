import { GrowthRings } from "./Graphics";
import { StreamVideo } from "./StreamVideo";
import type { Video } from "@/lib/db";
import { playbackSource } from "@/lib/playback";
import { embedSrc } from "@/lib/video-source";

export function VideoPlayer({ video }: { video: Video }) {
  const source = playbackSource(video);
  if (source.kind === "file") {
    return (
      <StreamVideo
        controls
        playsInline
        preload="metadata"
        controlsList="nodownload"
        className="w-full aspect-video bg-ink"
        src={source.src}
        poster={source.poster}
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
    <div className="relative w-full aspect-video bg-forest text-cream overflow-hidden flex flex-col items-center justify-center text-center p-6">
      <GrowthRings className="absolute inset-0 h-full w-full opacity-20" />
      <p className="relative font-serif text-2xl italic">
        {video.bunnyStatus === "failed" ? "Video non disponibile" : "Video in preparazione"}
      </p>
      {source.kind === "none" && source.processing && (
        <p className="relative mt-2 text-sm text-cream/70">Stiamo preparando le diverse qualità di riproduzione: torna tra qualche minuto.</p>
      )}
    </div>
  );
}
