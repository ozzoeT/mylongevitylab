import type { Video } from "./db";

export type VideoSource =
  /** Played in our own <video> element: an MP4 file or an HLS stream (.m3u8, e.g. Bunny Stream). */
  | { kind: "file"; src: string; poster?: string }
  | { kind: "youtube"; id: string }
  | { kind: "vimeo"; id: string }
  /** A provider's iframe player (Bunny embed mode). */
  | { kind: "embed"; src: string }
  /** Nothing to play yet; `processing` when the upload is still being encoded. */
  | { kind: "none"; processing?: boolean };

/** Sources that don't need the server: uploaded file on local disk, YouTube, Vimeo or a direct link. */
export function videoSource(video: Pick<Video, "id" | "fileName" | "externalUrl">): VideoSource {
  if (video.fileName) return { kind: "file", src: `/api/videos/${video.id}/stream` };
  const url = video.externalUrl;
  if (!url) return { kind: "none" };
  const yt = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/.exec(url);
  if (yt) return { kind: "youtube", id: yt[1] };
  const vimeo = /vimeo\.com\/(\d+)/.exec(url);
  if (vimeo) return { kind: "vimeo", id: vimeo[1] };
  return { kind: "file", src: url };
}

export const isHls = (src: string) => /\.m3u8($|\?)/.test(src);

/** Embed URL; `guided` enables autoplay and the postMessage API used by the workout player. */
export function embedSrc(source: VideoSource, guided = false): string | null {
  if (source.kind === "youtube") {
    return `https://www.youtube-nocookie.com/embed/${source.id}?rel=0${guided ? "&autoplay=1&playsinline=1&enablejsapi=1" : ""}`;
  }
  if (source.kind === "vimeo") return `https://player.vimeo.com/video/${source.id}${guided ? "?autoplay=1&playsinline=1" : ""}`;
  if (source.kind === "embed") return guided ? source.src.replace("autoplay=false", "autoplay=true") : source.src;
  return null;
}
