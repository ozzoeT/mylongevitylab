import type { Video } from "./db";

export type VideoSource =
  | { kind: "file"; src: string }
  | { kind: "youtube"; id: string }
  | { kind: "vimeo"; id: string }
  | { kind: "none" };

/** Works out how a video should be played: uploaded file, embeddable player or nothing yet. */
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

/** Embed URL; `guided` enables autoplay and the postMessage API used by the workout player. */
export function embedSrc(source: VideoSource, guided = false): string | null {
  if (source.kind === "youtube") {
    return `https://www.youtube-nocookie.com/embed/${source.id}?rel=0${guided ? "&autoplay=1&playsinline=1&enablejsapi=1" : ""}`;
  }
  if (source.kind === "vimeo") return `https://player.vimeo.com/video/${source.id}${guided ? "?autoplay=1&playsinline=1" : ""}`;
  return null;
}
