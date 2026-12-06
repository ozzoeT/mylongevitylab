"use client";

import { useEffect, useRef, type Ref, type VideoHTMLAttributes } from "react";
import { isHls } from "@/lib/video-source";

type Props = Omit<VideoHTMLAttributes<HTMLVideoElement>, "src"> & { src: string; videoRef?: Ref<HTMLVideoElement> };

/**
 * <video> that also plays HLS streams (several qualities, chosen by the connection): natively on Safari/iOS,
 * through hls.js elsewhere. Plain MP4 files are played as usual.
 */
export function StreamVideo({ src, videoRef, autoPlay, ...props }: Props) {
  const inner = useRef<HTMLVideoElement | null>(null);
  const hls = isHls(src);

  useEffect(() => {
    const el = inner.current;
    if (!el || !hls) return;
    if (el.canPlayType("application/vnd.apple.mpegurl")) {
      el.src = src;
      return;
    }
    let destroyed = false;
    let player: { destroy(): void } | null = null;
    import("hls.js").then(({ default: Hls }) => {
      if (destroyed) return;
      if (!Hls.isSupported()) {
        el.src = src;
        return;
      }
      const h = new Hls({ capLevelToPlayerSize: true });
      player = h;
      h.loadSource(src);
      h.attachMedia(el);
      if (autoPlay) h.on(Hls.Events.MANIFEST_PARSED, () => void el.play().catch(() => {}));
    });
    return () => {
      destroyed = true;
      player?.destroy();
    };
  }, [src, hls, autoPlay]);

  return (
    <video
      {...props}
      autoPlay={autoPlay}
      src={hls ? undefined : src}
      ref={(el) => {
        inner.current = el;
        if (typeof videoRef === "function") videoRef(el);
        else if (videoRef) (videoRef as { current: HTMLVideoElement | null }).current = el;
      }}
    />
  );
}
