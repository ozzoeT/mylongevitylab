"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Category, Video } from "@/lib/db";
import { AGE_GROUPS, GOALS, LEVELS, LIMITATIONS } from "@/lib/options";
import { FormMessage } from "./Form";

type UploadPermission = { endpoint: string; headers: Record<string, string> };

export function VideoForm({ categories, video, storage }: { categories: Category[]; video?: Video; storage: "bunny" | "local" }) {
  const router = useRouter();
  const [progress, setProgress] = useState<number | null>(null);
  const [phase, setPhase] = useState<string | null>(null);
  const [state, setState] = useState<{ error?: string; ok?: string }>();
  const hasMedia = Boolean(video?.fileName || video?.bunnyId);

  function done() {
    router.push("/admin/video");
    router.refresh();
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const file = data.get("file");
    if (storage === "bunny") {
      void saveWithBunny(data, file instanceof File && file.size > 0 ? file : null);
      return;
    }
    saveLocal(data);
  }

  /**
   * Bunny mode: the server saves the details and returns a signed permission, then the browser uploads the file
   * straight to Bunny (resumable: a dropped connection resumes where it stopped, without starting over).
   */
  async function saveWithBunny(data: FormData, file: File | null) {
    data.delete("file");
    if (file) {
      data.set("uploadType", file.type);
      data.set("uploadSize", String(file.size));
    }
    setState(undefined);
    setPhase("Salvataggio…");
    try {
      const res = await fetch(video ? `/api/admin/videos/${video.id}` : "/api/admin/videos", { method: "POST", body: data });
      const body = (await res.json().catch(() => ({}))) as { id?: string; upload?: UploadPermission; error?: string };
      if (!res.ok || !body.id) throw new Error(body.error ?? "Errore durante il salvataggio.");
      if (file && body.upload) {
        setProgress(0);
        setPhase(null);
        await uploadToBunny(file, body.upload, video?.title ?? String(data.get("title") ?? ""));
        setProgress(null);
        setPhase("Caricamento completato. Avvio la preparazione delle qualità video…");
        await fetch(`/api/admin/videos/${body.id}/bunny`, { method: "POST" }).catch(() => {});
      }
      done();
    } catch (err) {
      setProgress(null);
      setPhase(null);
      setState({ error: err instanceof Error ? err.message : "Errore durante il salvataggio." });
    }
  }

  async function uploadToBunny(file: File, permission: UploadPermission, title: string) {
    const { Upload } = await import("tus-js-client");
    await new Promise<void>((resolve, reject) => {
      const upload = new Upload(file, {
        endpoint: permission.endpoint,
        headers: permission.headers,
        retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
        chunkSize: 50 * 1024 * 1024,
        metadata: { filetype: file.type, title },
        onProgress: (sent, total) => setProgress(Math.min(99, Math.round((sent / total) * 100))),
        onSuccess: () => resolve(),
        onError: () => reject(new Error("Caricamento interrotto. Il video è salvato come bozza: riapri la scheda e ricarica il file.")),
      });
      upload.findPreviousUploads().then((previous) => {
        if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
        upload.start();
      });
    });
  }

  // Local mode (development): the file goes to our server. XHR instead of fetch to show upload progress.
  function saveLocal(data: FormData) {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", video ? `/api/admin/videos/${video.id}` : "/api/admin/videos");
    xhr.upload.onprogress = (ev) => ev.lengthComputable && setProgress(Math.round((ev.loaded / ev.total) * 100));
    xhr.onload = () => {
      setProgress(null);
      const body = JSON.parse(xhr.responseText || "{}");
      if (xhr.status >= 400) return setState({ error: body.error ?? "Errore durante il salvataggio." });
      done();
    };
    xhr.onerror = () => {
      setProgress(null);
      setState({ error: "Connessione interrotta durante il caricamento." });
    };
    setState(undefined);
    setProgress(0);
    xhr.send(data);
  }

  const checks = (name: string, list: readonly { value: string; label: string }[], selected: string[] = []) => (
    <div className="flex flex-wrap gap-2">
      {list.map((o) => (
        <label key={o.value} className="choice !py-2 !px-3 text-sm">
          <input type="checkbox" name={name} value={o.value} defaultChecked={selected.includes(o.value)} />
          {o.label}
        </label>
      ))}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-7">
      <FormMessage state={state} />
      <div>
        <label className="label" htmlFor="title">Titolo</label>
        <input id="title" name="title" className="input" required minLength={3} defaultValue={video?.title} />
      </div>
      <div>
        <label className="label" htmlFor="description">Descrizione ed esecuzione</label>
        <textarea id="description" name="description" rows={5} className="input" defaultValue={video?.description}
          placeholder="Obiettivo dell'esercizio, punti chiave dell'esecuzione, errori da evitare…" />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="categoryId">Categoria</label>
          <select id="categoryId" name="categoryId" className="input" required defaultValue={video?.categoryId}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="level">Livello</label>
          <select id="level" name="level" className="input" required defaultValue={video?.level ?? "base"}>
            {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="durationMin">Durata (minuti)</label>
          <input id="durationMin" name="durationMin" type="number" min={1} max={180} className="input" required defaultValue={video?.durationMin ?? 10} />
        </div>
      </div>

      <fieldset className="panel p-5 space-y-5">
        <legend className="eyebrow px-2">Per chi è questo video</legend>
        <div>
          <label className="label" htmlFor="primaryGoal">Obiettivo principale</label>
          <select id="primaryGoal" name="primaryGoal" className="input mb-4 max-w-sm" required defaultValue={video?.goals[0]}>
            {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
          <p className="label">Altri obiettivi</p>
          {checks("goals", GOALS, video?.goals)}
        </div>
        <div>
          <p className="label">Fasce d&apos;età consigliate <span className="font-normal text-muted">(nessuna = tutte)</span></p>
          {checks("ageGroups", AGE_GROUPS, video?.ageGroups)}
        </div>
        <div>
          <p className="label">Sconsigliato in caso di fastidi a</p>
          {checks("avoidFor", LIMITATIONS, video?.avoidFor)}
        </div>
      </fieldset>

      <fieldset className="panel p-5 space-y-5">
        <legend className="eyebrow px-2">Video</legend>
        <div>
          <label className="label" htmlFor="file">
            Carica file {hasMedia && <span className="font-normal text-muted">(lascia vuoto per mantenere quello attuale)</span>}
          </label>
          <input id="file" name="file" type="file" accept="video/mp4,video/webm,video/quicktime" className="block text-sm file:mr-4 file:border-0 file:bg-forest file:text-cream file:px-4 file:py-2 file:font-semibold file:cursor-pointer" />
          <p className="mt-1 text-xs text-muted">
            {storage === "bunny"
              ? "MP4, WebM o MOV fino a 10 GB. Carica pure l'originale: le diverse qualità vengono preparate in automatico (qualche minuto dopo il caricamento)."
              : "MP4, WebM o MOV fino a 1 GB. Archivio locale di sviluppo: in produzione configura Bunny Stream."}
          </p>
        </div>
        <div>
          <label className="label" htmlFor="externalUrl">Oppure link esterno (YouTube non in elenco, Vimeo, MP4)</label>
          <input id="externalUrl" name="externalUrl" type="url" className="input" placeholder="https://" defaultValue={video?.externalUrl ?? ""} />
        </div>
      </fieldset>

      <label className="flex items-center gap-3 text-sm font-semibold">
        <input type="checkbox" name="published" defaultChecked={video?.published ?? true} className="accent-forest h-4 w-4" />
        Pubblicato e visibile agli iscritti
      </label>

      {progress !== null && (
        <div>
          <div className="h-1.5 bg-sand"><div className="h-full bg-clay transition-all" style={{ width: `${progress}%` }} /></div>
          <p className="mt-1 text-xs text-muted">
            {progress < 100 ? `Caricamento ${progress}% · non chiudere la pagina` : "Salvataggio…"}
          </p>
        </div>
      )}
      {phase && <p className="text-sm text-muted">{phase}</p>}

      <button type="submit" className="btn btn-primary" disabled={progress !== null || phase !== null}>
        {video ? "Salva modifiche" : "Pubblica video"}
      </button>
    </form>
  );
}
