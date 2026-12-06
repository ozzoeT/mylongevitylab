import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { load } from "@/lib/db";
import { pickableVideos } from "@/lib/pickable-videos";
import { WorkoutForm } from "@/components/WorkoutForm";

export default async function NewWorkoutPage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/allenamenti" className="text-sm text-muted hover:text-clay">← Allenamenti</Link>
      <h1 className="mt-4 text-4xl text-forest mb-8">Nuovo allenamento</h1>
      <WorkoutForm videos={pickableVideos(await load("videos", "categories"))} />
    </>
  );
}
