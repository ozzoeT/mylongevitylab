"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as db from "@/lib/db";
import { slugify } from "@/lib/db";
import { removeVideoMedia } from "@/lib/video-upload";
import { requireAdmin } from "@/lib/auth";
import { GOALS, LEVELS } from "@/lib/options";
import type { Goal, Level } from "@/lib/options";
import type { FormState } from "./auth";

export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const primary = String(form.get("primaryGoal") ?? "");
  const others = form.getAll("goals").map(String).filter((g) => g !== primary && GOALS.some((o) => o.value === g));
  if (name.length < 2) return { error: "Il nome della categoria è obbligatorio." };
  if (!GOALS.some((o) => o.value === primary)) return { error: "Scegli l'obiettivo principale: serve al questionario per consigliarla." };
  const goals = [primary, ...others] as Goal[];

  const error = await db.saveCategoryRecord({ id: id || undefined, name, description, goals, slug: slugify(name) });
  if (error) return { error };
  revalidatePath("/", "layout");
  return { ok: id ? "Categoria aggiornata." : "Categoria creata." };
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  await db.deleteCategoryRecord(id);
  revalidatePath("/", "layout");
}

export async function deleteVideo(id: string) {
  await requireAdmin();
  const video = await db.deleteVideoRecord(id);
  if (video) await removeVideoMedia(video);
  revalidatePath("/", "layout");
  redirect("/admin/video");
}

export async function togglePublished(id: string) {
  await requireAdmin();
  await db.toggleVideoPublished(id);
  revalidatePath("/", "layout");
}

const MAX_REST_SEC = 600;

export async function saveWorkout(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const level = String(form.get("level") ?? "");
  const primary = String(form.get("primaryGoal") ?? "");
  const others = form.getAll("goals").map(String).filter((g) => g !== primary && GOALS.some((o) => o.value === g));
  const published = form.get("published") === "on";
  // Parallel lists keep the order chosen in the builder.
  const videoIds = form.getAll("stepVideo").map(String);
  const rests = form.getAll("stepRest").map((r) => Math.round(Number(r)));

  if (title.length < 3) return { error: "Il titolo dell'allenamento è obbligatorio." };
  if (!LEVELS.some((l) => l.value === level)) return { error: "Scegli il livello." };
  if (!GOALS.some((o) => o.value === primary)) return { error: "Scegli l'obiettivo principale: serve per consigliarlo agli iscritti." };
  if (videoIds.length < 2) return { error: "Un allenamento deve contenere almeno due esercizi." };
  if (rests.length !== videoIds.length || rests.some((r) => !Number.isFinite(r) || r < 0 || r > MAX_REST_SEC)) {
    return { error: `Il riposo di ogni esercizio deve essere tra 0 e ${MAX_REST_SEC} secondi.` };
  }

  const error = await db.saveWorkoutRecord({
    id: id || undefined,
    title,
    slug: slugify(title),
    description,
    level: level as Level,
    goals: [primary, ...others] as Goal[],
    steps: videoIds.map((videoId, i) => ({ videoId, restSec: rests[i] })),
    published,
  });
  if (error) return { error };
  revalidatePath("/", "layout");
  redirect("/admin/allenamenti");
}

export async function deleteWorkout(id: string) {
  await requireAdmin();
  await db.deleteWorkoutRecord(id);
  revalidatePath("/", "layout");
  redirect("/admin/allenamenti");
}

export async function toggleWorkoutPublished(id: string) {
  await requireAdmin();
  await db.toggleWorkoutPublished(id);
  revalidatePath("/", "layout");
}
