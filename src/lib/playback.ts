import "server-only";
import type { Video } from "./db";
import { bunnyConfig, bunnyPlayback } from "./bunny";
import { videoSource, type VideoSource } from "./video-source";

/** How a video should be played right now, with freshly signed links for videos hosted on Bunny Stream. */
export function playbackSource(video: Video): VideoSource {
  if (video.bunnyId) {
    if (video.bunnyStatus !== "ready" || !bunnyConfig()) return { kind: "none", processing: video.bunnyStatus !== "failed" };
    const p = bunnyPlayback(video.bunnyId);
    return p.kind === "hls" ? { kind: "file", src: p.src, poster: p.poster } : { kind: "embed", src: p.src };
  }
  return videoSource(video);
}
