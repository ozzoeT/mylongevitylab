import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { load } from "@/lib/db";
import { GOALS, labelOf, LEVELS, LIMITATIONS } from "@/lib/options";
import { formatClock, resolveSteps, totalSeconds } from "@/lib/workouts";
import { playbackSource } from "@/lib/playback";
import { WorkoutRunner, type RunnerStep } from "@/components/WorkoutRunner";

export default async function WorkoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireAccess();
  const { slug } = await params;
  const { workouts, videos, categories } = await load("workouts", "videos", "categories");
  const isAdmin = user.role === "ADMIN";
  const workout = workouts.find((w) => w.slug === slug && (w.published || isAdmin));
  if (!workout) notFound();

  const steps = resolveSteps(workout, videos, isAdmin);
  const catById = new Map(categories.map((c) => [c.id, c]));
  const runnerSteps: RunnerStep[] = steps.map(({ video, restSec }, i) => ({
    key: `${i}-${video.id}`,
    title: video.title,
    description: video.description,
    durationMin: video.durationMin,
    restSec,
    categoryName: catById.get(video.categoryId)?.name ?? "",
    source: playbackSource(video),
  }));

  const limitations = user.questionnaire?.limitations ?? [];
  const sensitive = [...new Set(steps.flatMap((s) => s.video.avoidFor.filter((l) => limitations.includes(l))))];
  const times = (user.workoutLog ?? []).filter((l) => l.workoutId === workout.id).length;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <Link href="/area/allenamenti" className="text-sm text-muted hover:text-clay">← Allenamenti</Link>

      <div className="mt-6 grid gap-8 md:grid-cols-[2fr_1fr] items-end">
        <div>
          <p className="eyebrow">Allenamento guidato{!workout.published && " · bozza"}</p>
          <h1 className="mt-4 text-4xl md:text-5xl text-forest">{workout.title}</h1>
          {workout.description && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink/80">{workout.description}</p>}
        </div>
        <dl className="panel p-5 text-sm grid grid-cols-2 gap-y-2">
          <dt className="text-muted">Durata</dt><dd className="font-semibold">circa {formatClock(totalSeconds(steps))}</dd>
          <dt className="text-muted">Esercizi</dt><dd className="font-semibold">{steps.length}</dd>
          <dt className="text-muted">Livello</dt><dd className="font-semibold">{labelOf(LEVELS, workout.level)}</dd>
          <dt className="text-muted">Obiettivo</dt><dd className="font-semibold">{labelOf(GOALS, workout.goals[0])}</dd>
          {times > 0 && (<><dt className="text-muted">Completato</dt><dd className="font-semibold text-clay">{times}×</dd></>)}
        </dl>
      </div>

      {sensitive.length > 0 && (
        <p className="mt-8 border-l-2 border-clay bg-clay-soft/40 px-4 py-3 text-sm">
          Alcuni esercizi sono sconsigliati in caso di fastidi a {sensitive.map((l) => labelOf(LIMITATIONS, l).toLowerCase()).join(", ")}: puoi
          saltarli con il tasto <strong>Avanti</strong> durante l&apos;allenamento.
        </p>
      )}

      <div className="mt-10">
        {runnerSteps.length < 2 ? (
          <p className="text-muted">Questo allenamento non ha ancora abbastanza esercizi disponibili.</p>
        ) : (
          <WorkoutRunner workoutId={workout.id} steps={runnerSteps} />
        )}
      </div>
    </div>
  );
}
