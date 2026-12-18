import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { readData } from "@/lib/db";
import { recommend } from "@/lib/recommend";
import { formatDuration, recommendWorkout, resolveSteps, totalSeconds } from "@/lib/workouts";
import { FITNESS_LEVELS, GOALS, labelOf, LIMITATIONS } from "@/lib/options";
import { VideoCard } from "@/components/VideoCard";

export default async function MyPathPage({ searchParams }: { searchParams: Promise<{ nuovo?: string }> }) {
  const user = await requireAccess();
  if (user.role === "ADMIN" && !user.questionnaire) redirect("/area/libreria");
  if (!user.questionnaire) redirect("/area/questionario");
  const { nuovo } = await searchParams;

  const { videos, categories, workouts } = (await readData());
  const q = user.questionnaire;
  const { primaryCategory, path } = recommend(videos, categories, q);
  const workout = recommendWorkout(workouts, videos, q);
  const workoutSteps = workout ? resolveSteps(workout, videos) : [];
  const catById = new Map(categories.map((c) => [c.id, c]));
  const done = path.filter((v) => user.completedVideoIds.includes(v.id)).length;
  const next = path.find((v) => !user.completedVideoIds.includes(v.id));

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      {nuovo && (
        <p className="mb-8 border-l-2 border-forest bg-sage-soft px-4 py-3 text-sm">
          Questionario salvato. Ecco il percorso pensato per te.
        </p>
      )}

      <div className="grid gap-10 md:grid-cols-[1.6fr_1fr] items-end">
        <div>
          <p className="eyebrow">Ciao {user.name.split(" ")[0]}</p>
          <h1 className="mt-4 text-4xl md:text-5xl text-forest">
            Il tuo percorso parte da <em className="italic text-clay">{primaryCategory?.name ?? "qui"}</em>.
          </h1>
          {primaryCategory && <p className="mt-4 max-w-xl text-ink/75">{primaryCategory.description}</p>}
        </div>
        <div className="panel p-6 text-sm">
          <p className="eyebrow mb-3">Il tuo profilo</p>
          <dl className="grid grid-cols-2 gap-y-2">
            <dt className="text-muted">Età</dt><dd>{q.age} anni</dd>
            <dt className="text-muted">Preparazione</dt><dd>{labelOf(FITNESS_LEVELS, q.fitness)}</dd>
            <dt className="text-muted">Obiettivo</dt><dd>{labelOf(GOALS, q.goal)}</dd>
            <dt className="text-muted">Attenzione a</dt>
            <dd>{q.limitations.length ? q.limitations.map((l) => labelOf(LIMITATIONS, l)).join(", ") : "—"}</dd>
          </dl>
          <Link href="/area/questionario" className="link mt-4 inline-block">Aggiorna il questionario</Link>
        </div>
      </div>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5">
        <h2 className="text-2xl text-forest">La tua sequenza · {path.length} video</h2>
        <div className="flex items-center gap-4 text-sm">
          <div className="h-1.5 w-40 bg-sand" aria-hidden>
            <div className="h-full bg-clay" style={{ width: `${path.length ? (done / path.length) * 100 : 0}%` }} />
          </div>
          <span className="font-semibold">{done}/{path.length} completati</span>
        </div>
      </div>

      {next && (
        <Link href={`/area/video/${next.id}`} className="mt-6 flex flex-wrap items-center justify-between gap-4 bg-forest text-cream px-6 py-5 hover:bg-forest-deep">
          <span>
            <span className="eyebrow !text-clay-soft block mb-1">Prossima sessione</span>
            <span className="font-serif text-2xl">{next.title}</span>
          </span>
          <span className="text-sm font-semibold">{formatDuration(next.durationSec)} →</span>
        </Link>
      )}

      {workout && (
        <Link
          href={`/area/allenamenti/${workout.slug}`}
          className="mt-3 flex flex-wrap items-center justify-between gap-4 border border-clay bg-paper px-6 py-5 hover:bg-clay-soft/30"
        >
          <span>
            <span className="eyebrow block mb-1">Allenamento guidato consigliato</span>
            <span className="font-serif text-2xl text-forest">{workout.title}</span>
          </span>
          <span className="text-sm font-semibold text-clay">
            {workoutSteps.length} esercizi · {Math.round(totalSeconds(workoutSteps) / 60)} min ▶
          </span>
        </Link>
      )}

      {path.length === 0 ? (
        <p className="mt-10 text-muted">Non ci sono ancora video adatti al tuo profilo: l&apos;istruttore ne sta preparando di nuovi.</p>
      ) : (
        <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {path.map((v, i) => (
            <VideoCard key={v.id} video={v} category={catById.get(v.categoryId)} index={i + 1} done={user.completedVideoIds.includes(v.id)} />
          ))}
        </div>
      )}

      <div className="mt-16 text-center">
        <Link href="/area/libreria" className="btn btn-ghost text-forest">Esplora tutta la libreria</Link>
      </div>
    </div>
  );
}
