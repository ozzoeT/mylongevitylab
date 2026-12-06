import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { load } from "@/lib/db";
import { pickableVideos } from "@/lib/pickable-videos";
import { WorkoutForm } from "@/components/WorkoutForm";
import { deleteWorkout } from "@/app/actions/admin";

export default async function EditWorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const data = await load("videos", "categories", "workouts");
  const workout = data.workouts.find((w) => w.id === id);
  if (!workout) notFound();

  return (
    <>
      <Link href="/admin/allenamenti" className="text-sm text-muted hover:text-clay">← Allenamenti</Link>
      <div className="mt-4 mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl text-forest">{workout.title}</h1>
        <Link href={`/area/allenamenti/${workout.slug}`} className="link text-sm">Prova come iscritto ↗</Link>
      </div>
      <WorkoutForm videos={pickableVideos(data)} workout={workout} />
      <form action={deleteWorkout.bind(null, workout.id)} className="mt-14 border-t border-sand pt-6">
        <button className="text-sm text-clay-dark underline underline-offset-4 cursor-pointer">Elimina questo allenamento</button>
      </form>
    </>
  );
}
