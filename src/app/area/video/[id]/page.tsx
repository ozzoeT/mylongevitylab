import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { readData } from "@/lib/db";
import { formatDuration } from "@/lib/workouts";
import { AGE_GROUPS, GOALS, labelOf, LEVELS, LIMITATIONS } from "@/lib/options";
import { VideoPlayer } from "@/components/VideoPlayer";
import { VideoCard } from "@/components/VideoCard";
import { toggleCompleted } from "@/app/actions/member";

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess();
  const { id } = await params;
  const { videos, categories, workouts } = (await readData());
  const video = videos.find((v) => v.id === id && (v.published || user.role === "ADMIN"));
  if (!video) notFound();
  const inWorkouts = workouts.filter((w) => w.published && w.steps.some((s) => s.videoId === video.id));
  const category = categories.find((c) => c.id === video.categoryId);
  const done = user.completedVideoIds.includes(video.id);
  const related = videos
    .filter((v) => v.published && v.categoryId === video.categoryId && v.id !== video.id)
    .filter((v) => !v.avoidFor.some((l) => user.questionnaire?.limitations.includes(l)))
    .slice(0, 3);
  const toggle = toggleCompleted.bind(null, video.id);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      {category && (
        <Link href={`/area/libreria/${category.slug}`} className="text-sm text-muted hover:text-clay">
          ← {category.name}
        </Link>
      )}
      <div className="mt-6">
        <VideoPlayer video={video} />
      </div>

      <div className="mt-10 grid gap-10 md:grid-cols-[2fr_1fr]">
        <div>
          <h1 className="text-4xl text-forest">{video.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-ink/80 whitespace-pre-line">{video.description}</p>
          <form action={toggle} className="mt-8">
            <button className={`btn ${done ? "btn-ghost text-forest" : "btn-clay"}`}>
              {done ? "✓ Completato — annulla" : "Segna come completato"}
            </button>
          </form>
        </div>
        <aside className="panel p-6 text-sm h-fit">
          <dl className="space-y-3">
            <div className="flex justify-between"><dt className="text-muted">Livello</dt><dd className="font-semibold">{labelOf(LEVELS, video.level)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Durata</dt><dd className="font-semibold">{formatDuration(video.durationSec)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Età</dt><dd className="font-semibold text-right">{video.ageGroups.length ? video.ageGroups.map((a) => labelOf(AGE_GROUPS, a)).join(", ") : "Tutte"}</dd></div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {video.goals.map((g) => <span key={g} className="tag">{labelOf(GOALS, g)}</span>)}
          </div>
          {video.avoidFor.length > 0 && (
            <p className="mt-5 border-l-2 border-clay pl-3 text-xs text-ink/75">
              Sconsigliato in caso di fastidi a: {video.avoidFor.map((l) => labelOf(LIMITATIONS, l).toLowerCase()).join(", ")}.
            </p>
          )}
          {inWorkouts.length > 0 && (
            <div className="mt-5 border-t border-sand pt-4">
              <p className="text-muted mb-2">Fa parte degli allenamenti</p>
              <ul className="space-y-1">
                {inWorkouts.map((w) => (
                  <li key={w.id}><Link href={`/area/allenamenti/${w.slug}`} className="link">{w.title}</Link></li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="text-2xl text-forest border-t border-ink pt-5">Nella stessa categoria</h2>
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((v, i) => (
              <VideoCard key={v.id} video={v} category={category} index={i + 1} done={user.completedVideoIds.includes(v.id)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
