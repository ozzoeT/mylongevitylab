import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { categoryExists, createVideo, newId, updateVideo, VIDEO_DIR, type Video, type VideoFields } from "@/lib/db";
import { bunnyConfig, createBunnyVideo, deleteBunnyVideo, uploadCredentials } from "@/lib/bunny";
import { getCurrentUser } from "@/lib/auth";
import { AGE_GROUPS, GOALS, LEVELS, LIMITATIONS } from "@/lib/options";

const ALLOWED = new Map([
  ["video/mp4", ".mp4"],
  ["video/webm", ".webm"],
  ["video/quicktime", ".mov"],
]);
const MAX_LOCAL_BYTES = 1024 * 1024 * 1024;
const MAX_BUNNY_BYTES = 10 * 1024 * 1024 * 1024;

/** Where uploaded files go: Bunny Stream when configured, otherwise the server's own disk (development only). */
export function storageMode(): "bunny" | "local" {
  return bunnyConfig() ? "bunny" : "local";
}


async function parseFields(form: FormData): Promise<VideoFields | string> {
  const pick = (list: readonly { value: string }[], key: string) =>
    form.getAll(key).map(String).filter((v) => list.some((o) => o.value === v));
  const title = String(form.get("title") ?? "").trim();
  const categoryId = String(form.get("categoryId") ?? "");
  const level = String(form.get("level") ?? "");
  const durationMin = Number(form.get("durationMin"));
  const externalUrl = String(form.get("externalUrl") ?? "").trim() || null;

  if (title.length < 3) return "Il titolo è obbligatorio.";
  if (!(await categoryExists(categoryId))) return "Seleziona una categoria.";
  if (!LEVELS.some((l) => l.value === level)) return "Seleziona un livello.";
  if (!Number.isFinite(durationMin) || durationMin <= 0 || durationMin > 180) return "Durata non valida (minuti).";
  if (externalUrl && !/^https:\/\//.test(externalUrl)) return "Il link esterno deve iniziare con https://";
  const primary = String(form.get("primaryGoal") ?? "");
  if (!GOALS.some((g) => g.value === primary)) return "Seleziona l'obiettivo principale.";
  const goals = [primary, ...pick(GOALS, "goals").filter((g) => g !== primary)];

  return {
    title,
    description: String(form.get("description") ?? "").trim(),
    categoryId,
    level: level as Video["level"],
    durationMin: Math.round(durationMin),
    goals: goals as Video["goals"],
    ageGroups: pick(AGE_GROUPS, "ageGroups") as Video["ageGroups"],
    avoidFor: pick(LIMITATIONS, "avoidFor") as Video["avoidFor"],
    externalUrl,
    published: form.get("published") === "on",
  };
}

async function saveFile(file: File): Promise<string | { error: string }> {
  const ext = ALLOWED.get(file.type);
  if (!ext) return { error: "Formato non supportato: usa MP4, WebM o MOV." };
  if (file.size > MAX_LOCAL_BYTES) return { error: "Il file supera 1 GB." };
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  const name = `${newId()}${ext}`;
  await pipeline(Readable.fromWeb(file.stream() as never), fs.createWriteStream(path.join(VIDEO_DIR, name)));
  return name;
}

/** Deletes the media behind a video record: local file and/or the video on Bunny. */
export async function removeVideoMedia(video: Pick<Video, "fileName" | "bunnyId">) {
  if (video.fileName) fs.rmSync(path.join(VIDEO_DIR, path.basename(video.fileName)), { force: true });
  if (video.bunnyId) await deleteBunnyVideo(video.bunnyId);
}

type Media = Pick<Video, "fileName" | "bunnyId" | "bunnyStatus">;

/**
 * Create (no id) or update (id) a video. Multipart form with the video fields and either:
 * - `file` (local mode): the file itself, saved on the server's disk;
 * - `uploadType` + `uploadSize` (Bunny mode): the file stays in the browser, which receives a signed permission
 *   in the response and uploads it straight to Bunny Stream.
 */
export async function handleSave(request: Request, id?: string) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return Response.json({ error: "Non autorizzato." }, { status: 403 });

  const form = await request.formData();
  const fields = await parseFields(form);
  if (typeof fields === "string") return Response.json({ error: fields }, { status: 400 });

  let media: Media | undefined;
  const file = form.get("file");
  const uploadType = String(form.get("uploadType") ?? "");
  if (uploadType && storageMode() === "bunny") {
    const size = Number(form.get("uploadSize"));
    if (!ALLOWED.has(uploadType)) return Response.json({ error: "Formato non supportato: usa MP4, WebM o MOV." }, { status: 400 });
    if (!(size > 0) || size > MAX_BUNNY_BYTES) return Response.json({ error: "Il file supera 10 GB." }, { status: 400 });
    try {
      media = { fileName: null, bunnyId: await createBunnyVideo(fields.title), bunnyStatus: "uploading" };
    } catch (e) {
      console.error(e);
      return Response.json({ error: "Bunny Stream non risponde: riprova tra poco." }, { status: 502 });
    }
  } else if (file instanceof File && file.size > 0) {
    const saved = await saveFile(file);
    if (typeof saved !== "string") return Response.json(saved, { status: 400 });
    media = { fileName: saved, bunnyId: null, bunnyStatus: null };
  }

  if (!id && !media && !fields.externalUrl) {
    return Response.json({ error: "Carica un file video oppure indica un link esterno." }, { status: 400 });
  }

  let videoId = id;
  try {
    if (!id) {
      videoId = newId();
      await createVideo({ id: videoId, createdAt: new Date().toISOString(), fileName: null, bunnyId: null, bunnyStatus: null, ...fields, ...media });
    } else {
      const before = await updateVideo(id, fields, media);
      if (!before) {
        if (media) await removeVideoMedia(media);
        return Response.json({ error: "Video non trovato." }, { status: 404 });
      }
      // The new file replaces the old one.
      if (media) await removeVideoMedia(before);
    }
  } catch (e) {
    if (media) await removeVideoMedia(media);
    throw e;
  }

  return Response.json({ id: videoId, upload: media?.bunnyId ? uploadCredentials(media.bunnyId) : undefined });
}
