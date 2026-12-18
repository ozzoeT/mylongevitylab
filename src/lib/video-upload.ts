import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { mutate, newId, readData, VIDEO_DIR, type Video } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { bunnyConfigured, deleteFromBunny, uploadToBunny } from "@/lib/bunny";
import { AGE_GROUPS, GOALS, LEVELS, LIMITATIONS } from "@/lib/options";

const ALLOWED = new Map([
  ["video/mp4", ".mp4"],
  ["video/webm", ".webm"],
  ["video/quicktime", ".mov"],
]);
const MAX_BYTES = 1024 * 1024 * 1024;

type Fields = Omit<Video, "id" | "createdAt" | "fileName" | "bunnyId">;

async function parseFields(form: FormData): Promise<Fields | string> {
  const pick = (list: readonly { value: string }[], key: string) =>
    form.getAll(key).map(String).filter((v) => list.some((o) => o.value === v));
  const title = String(form.get("title") ?? "").trim();
  const categoryId = String(form.get("categoryId") ?? "");
  const level = String(form.get("level") ?? "");
  const minutes = Number(form.get("durationMinutes") || 0);
  const seconds = Number(form.get("durationSeconds") || 0);
  const durationSec = Math.round(minutes * 60 + seconds);
  const externalUrl = String(form.get("externalUrl") ?? "").trim() || null;

  if (title.length < 3) return "Il titolo è obbligatorio.";
  if (!(await readData()).categories.some((c) => c.id === categoryId)) return "Seleziona una categoria.";
  if (!LEVELS.some((l) => l.value === level)) return "Seleziona un livello.";
  if (!Number.isFinite(durationSec) || minutes < 0 || seconds < 0 || seconds >= 60 || durationSec < 5 || durationSec > 180 * 60) {
    return "Durata non valida: da 5 secondi a 180 minuti.";
  }
  if (externalUrl && !/^https:\/\//.test(externalUrl)) return "Il link esterno deve iniziare con https://";
  const primary = String(form.get("primaryGoal") ?? "");
  if (!GOALS.some((g) => g.value === primary)) return "Seleziona l'obiettivo principale.";
  const goals = [primary, ...pick(GOALS, "goals").filter((g) => g !== primary)];

  return {
    title,
    description: String(form.get("description") ?? "").trim(),
    categoryId,
    level: level as Video["level"],
    durationSec,
    goals: goals as Video["goals"],
    ageGroups: pick(AGE_GROUPS, "ageGroups") as Video["ageGroups"],
    avoidFor: pick(LIMITATIONS, "avoidFor") as Video["avoidFor"],
    externalUrl,
    published: form.get("published") === "on",
  };
}

async function saveFile(file: File, title: string): Promise<{ fileName: string | null; bunnyId: string | null } | { error: string }> {
  const ext = ALLOWED.get(file.type);
  if (!ext) return { error: "Formato non supportato: usa MP4, WebM o MOV." };
  if (file.size > MAX_BYTES) return { error: "Il file supera 1 GB." };
  if (bunnyConfigured()) {
    try {
      return { fileName: null, bunnyId: await uploadToBunny(file, title) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Upload su Bunny fallito." };
    }
  }
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  const name = `${newId()}${ext}`;
  await pipeline(Readable.fromWeb(file.stream() as never), fs.createWriteStream(path.join(VIDEO_DIR, name)));
  return { fileName: name, bunnyId: null };
}

/** Create (no id) or update (id) a video. Multipart so large files can be uploaded. */
export async function handleSave(request: Request, id?: string) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return Response.json({ error: "Non autorizzato." }, { status: 403 });

  const form = await request.formData();
  const fields = await parseFields(form);
  if (typeof fields === "string") return Response.json({ error: fields }, { status: 400 });

  const file = form.get("file");
  let fileName: string | null = null;
  let bunnyId: string | null = null;
  if (file instanceof File && file.size > 0) {
    const saved = await saveFile(file, fields.title);
    if ("error" in saved) return Response.json(saved, { status: 400 });
    ({ fileName, bunnyId } = saved);
  }
  const uploaded = Boolean(fileName || bunnyId);

  if (!id && !uploaded && !fields.externalUrl) {
    return Response.json({ error: "Carica un file video oppure indica un link esterno." }, { status: 400 });
  }

  const result = await mutate((data) => {
    if (!id) {
      const video: Video = { id: newId(), createdAt: new Date().toISOString(), fileName, bunnyId, ...fields };
      data.videos.push(video);
      return { id: video.id, oldFile: null as string | null, oldBunny: null as string | null };
    }
    const video = data.videos.find((v) => v.id === id);
    if (!video) return null;
    const oldFile = uploaded ? video.fileName : null;
    const oldBunny = uploaded ? (video.bunnyId ?? null) : null;
    Object.assign(video, fields, uploaded ? { fileName, bunnyId } : {});
    return { id: video.id, oldFile, oldBunny };
  });
  if (!result) return Response.json({ error: "Video non trovato." }, { status: 404 });
  if (result.oldFile) fs.rmSync(path.join(VIDEO_DIR, result.oldFile), { force: true });
  if (result.oldBunny) await deleteFromBunny(result.oldBunny);
  return Response.json({ id: result.id });
}
