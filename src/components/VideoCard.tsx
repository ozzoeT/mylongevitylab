import Link from "next/link";
import type { Category, Video } from "@/lib/db";
import { labelOf, LEVELS } from "@/lib/options";
import { formatDuration } from "@/lib/workouts";
import { VideoPoster } from "./Graphics";

export function VideoCard({
  video,
  category,
  index,
  done,
}: {
  video: Video;
  category?: Category;
  index: number;
  done?: boolean;
}) {
  return (
    <Link href={`/area/video/${video.id}`} className="group block">
      <div className="transition-transform duration-300 group-hover:-translate-y-1">
        <VideoPoster index={index} label={category?.name ?? ""} duration={formatDuration(video.durationSec)} tone={category?.order ? category.order - 1 : 0} done={done} />
      </div>
      <div className="pt-3">
        <h3 className="text-lg group-hover:text-clay transition-colors">{video.title}</h3>
        <p className="mt-1 text-xs text-muted uppercase tracking-wider font-semibold">
          {labelOf(LEVELS, video.level)} · {formatDuration(video.durationSec)}
        </p>
      </div>
    </Link>
  );
}
