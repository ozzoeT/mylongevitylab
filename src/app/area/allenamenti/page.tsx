import Link from "next/link";
import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth";
import { load } from "@/lib/db";
import { GOALS, labelOf, LEVELS } from "@/lib/options";
import { resolveSteps, totalSeconds } from "@/lib/workouts";
import { VideoPoster } from "@/components/Graphics";

export const metadata: Metadata = { title: "Allenamenti" };

export default async function WorkoutsPage() {
  const user = await requireAccess();
  const { workouts, videos } = await load("workouts", "videos");
  const limitations = user.questionnaire?.limitations ?? [];
  const list = workouts
    .filter((w) => w.published)
    .map((w) => ({ workout: w, steps: resolveSteps(w, videos) }))
    .filter((x) => x.steps.length >= 2)
    .sort((a, b) => LEVELS.findIndex((l) => l.value === a.workout.level) - LEVELS.findIndex((l) => l.value === b.workout.level));

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <p className="eyebrow">Allenamenti guidati</p>
      <h1 className="mt-4 text-4xl md:text-5xl text-forest">Premi play, al resto pensiamo noi.</h1>
      <p className="mt-4 max-w-2xl text-ink/75">
        Sequenze di esercizi già pronte: ogni video parte da solo, il timer scandisce i riposi e ti accompagna all&apos;esercizio successivo.
      </p>

      {list.length === 0 ? (
        <p className="mt-12 text-muted">L&apos;istruttore sta preparando i primi allenamenti guidati.</p>
      ) : (
        <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {list.map(({ workout: w, steps }, i) => {
            const times = (user.workoutLog ?? []).filter((l) => l.workoutId === w.id).length;
            const caution = steps.some((s) => s.video.avoidFor.some((l) => limitations.includes(l)));
            return (
              <Link key={w.id} href={`/area/allenamenti/${w.slug}`} className="group block">
                <div className="transition-transform duration-300 group-hover:-translate-y-1">
                  <VideoPoster
                    index={i + 1}
                    label={`${steps.length} esercizi · ${labelOf(LEVELS, w.level)}`}
                    minutes={Math.round(totalSeconds(steps) / 60)}
                    tone={i}
                    done={times > 0}
                  />
                </div>
                <h2 className="mt-4 text-2xl group-hover:text-clay transition-colors">{w.title}</h2>
                <p className="mt-2 text-sm text-ink/75 leading-relaxed">{w.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {w.goals.map((g) => <span key={g} className="tag">{labelOf(GOALS, g)}</span>)}
                </div>
                {times > 0 && <p className="mt-2 text-xs font-semibold text-clay">Completato {times === 1 ? "una volta" : `${times} volte`}</p>}
                {caution && <p className="mt-2 text-xs text-ink/70 border-l-2 border-clay pl-2">Contiene esercizi da fare con attenzione per le tue zone delicate.</p>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
