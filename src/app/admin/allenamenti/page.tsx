import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { load } from "@/lib/db";
import { GOALS, labelOf, LEVELS } from "@/lib/options";
import { formatClock, resolveSteps, totalSeconds } from "@/lib/workouts";
import { toggleWorkoutPublished } from "@/app/actions/admin";

export default async function AdminWorkouts() {
  await requireAdmin();
  const { workouts, videos, users } = await load("workouts", "videos", "users");
  const completions = new Map<string, number>();
  for (const u of users) for (const l of u.workoutLog ?? []) completions.set(l.workoutId, (completions.get(l.workoutId) ?? 0) + 1);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Contenuti</p>
          <h1 className="mt-3 text-4xl text-forest">Allenamenti guidati</h1>
          <p className="mt-2 text-sm text-muted max-w-xl">Sequenze di video con riposi temporizzati: l&apos;iscritto preme play e il player lo guida da un esercizio all&apos;altro.</p>
        </div>
        <Link href="/admin/allenamenti/nuovo" className="btn btn-clay">+ Nuovo allenamento</Link>
      </div>
      {workouts.length === 0 ? (
        <p className="mt-10 text-muted">Nessun allenamento ancora: creane uno a partire dai video della libreria.</p>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink text-left text-xs uppercase tracking-wider text-muted">
                <th className="py-3 pr-4">Titolo</th>
                <th className="py-3 pr-4">Livello</th>
                <th className="py-3 pr-4">Obiettivo</th>
                <th className="py-3 pr-4">Completamenti</th>
                <th className="py-3 pr-4">Stato</th>
              </tr>
            </thead>
            <tbody>
              {workouts.map((w) => {
                const steps = resolveSteps(w, videos, true);
                return (
                  <tr key={w.id} className="border-b border-sand">
                    <td className="py-3 pr-4">
                      <Link href={`/admin/allenamenti/${w.id}`} className="font-semibold hover:text-clay">{w.title}</Link>
                      <span className="block text-xs text-muted">{steps.length} esercizi · {formatClock(totalSeconds(steps))}</span>
                    </td>
                    <td className="py-3 pr-4">{labelOf(LEVELS, w.level)}</td>
                    <td className="py-3 pr-4">{labelOf(GOALS, w.goals[0])}</td>
                    <td className="py-3 pr-4">{completions.get(w.id) ?? 0}</td>
                    <td className="py-3 pr-4">
                      <form action={toggleWorkoutPublished.bind(null, w.id)}>
                        <button className={`tag cursor-pointer ${w.published ? "!text-forest !border-sage" : ""}`}>
                          {w.published ? "Pubblicato" : "Bozza"}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
