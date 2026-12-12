"use server";

import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteFromBunny } from "@/lib/bunny";
import { mutate, newId, slugify, VIDEO_DIR } from "@/lib/db";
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

  const error = await mutate((data) => {
    const slug = slugify(name);
    if (data.categories.some((c) => c.slug === slug && c.id !== id)) return "Esiste già una categoria con questo nome.";
    if (id) {
      const c = data.categories.find((x) => x.id === id);
      if (!c) return "Categoria non trovata.";
      Object.assign(c, { name, description, goals, slug });
    } else {
      data.categories.push({ id: newId(), slug, name, description, goals, order: data.categories.length + 1 });
    }
    return null;
  });
  if (error) return { error };
  revalidatePath("/", "layout");
  return { ok: id ? "Categoria aggiornata." : "Categoria creata." };
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  await mutate((data) => {
    if (data.videos.some((v) => v.categoryId === id)) return;
    data.categories = data.categories.filter((c) => c.id !== id);
  });
  revalidatePath("/", "layout");
}

export async function deleteVideo(id: string) {
  await requireAdmin();
  const removed = await mutate((data) => {
    const v = data.videos.find((x) => x.id === id);
    data.videos = data.videos.filter((x) => x.id !== id);
    for (const u of data.users) u.completedVideoIds = u.completedVideoIds.filter((x) => x !== id);
    for (const w of data.workouts) w.steps = w.steps.filter((s) => s.videoId !== id);
    return { fileName: v?.fileName ?? null, bunnyId: v?.bunnyId ?? null };
  });
  if (removed.fileName) fs.rmSync(path.join(VIDEO_DIR, removed.fileName), { force: true });
  if (removed.bunnyId) await deleteFromBunny(removed.bunnyId);
  revalidatePath("/", "layout");
  redirect("/admin/video");
}

export async function togglePublished(id: string) {
  await requireAdmin();
  await mutate((data) => {
    const v = data.videos.find((x) => x.id === id);
    if (v) v.published = !v.published;
  });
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

  const error = await mutate((data) => {
    if (videoIds.some((v) => !data.videos.some((x) => x.id === v))) return "Uno dei video selezionati non esiste più.";
    const slug = slugify(title);
    if (data.workouts.some((w) => w.slug === slug && w.id !== id)) return "Esiste già un allenamento con questo titolo.";
    const fields = {
      title,
      slug,
      description,
      level: level as Level,
      goals: [primary, ...others] as Goal[],
      steps: videoIds.map((videoId, i) => ({ videoId, restSec: rests[i] })),
      published,
    };
    if (id) {
      const w = data.workouts.find((x) => x.id === id);
      if (!w) return "Allenamento non trovato.";
      Object.assign(w, fields);
    } else {
      data.workouts.push({ id: newId(), createdAt: new Date().toISOString(), ...fields });
    }
    return null;
  });
  if (error) return { error };
  revalidatePath("/", "layout");
  redirect("/admin/allenamenti");
}

export async function deleteWorkout(id: string) {
  await requireAdmin();
  await mutate((data) => {
    data.workouts = data.workouts.filter((w) => w.id !== id);
  });
  revalidatePath("/", "layout");
  redirect("/admin/allenamenti");
}

export async function toggleWorkoutPublished(id: string) {
  await requireAdmin();
  await mutate((data) => {
    const w = data.workouts.find((x) => x.id === id);
    if (w) w.published = !w.published;
  });
  revalidatePath("/", "layout");
}
