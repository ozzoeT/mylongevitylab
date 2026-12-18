"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Category, Video } from "@/lib/db";
import { AGE_GROUPS, GOALS, LEVELS, LIMITATIONS } from "@/lib/options";
import { FormMessage } from "./Form";

export function VideoForm({ categories, video }: { categories: Category[]; video?: Video }) {
  const router = useRouter();
  const [progress, setProgress] = useState<number | null>(null);
  const [state, setState] = useState<{ error?: string; ok?: string }>();
  const initialSec = video?.durationSec ?? 600;
  const [minutes, setMinutes] = useState(String(Math.floor(initialSec / 60)));
  const [seconds, setSeconds] = useState(String(initialSec % 60));
  const [durationHint, setDurationHint] = useState<string | null>(null);

  // Read the length from the chosen file's metadata, in the browser, before any upload.
  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.currentTarget.files?.[0];
    setDurationHint(null);
    if (!file) return;
    const url = URL.createObjectURL(file);
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.muted = true;
    const done = () => {
      URL.revokeObjectURL(url);
      probe.removeAttribute("src");
      probe.load();
    };
    probe.onloadedmetadata = () => {
      const sec = probe.duration;
      done();
      if (!Number.isFinite(sec) || sec <= 0) {
        setDurationHint("Durata non leggibile da questo file: inseriscila a mano.");
        return;
      }
      const total = Math.min(180 * 60, Math.max(5, Math.round(sec)));
      setMinutes(String(Math.floor(total / 60)));
      setSeconds(String(total % 60));
      setDurationHint("Letta dal file. Puoi modificarla.");
    };
    probe.onerror = () => {
      done();
      setDurationHint("Durata non leggibile da questo file: inseriscila a mano.");
    };
    probe.src = url;
  }

  // XHR instead of fetch so we can show upload progress for large files.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", video ? `/api/admin/videos/${video.id}` : "/api/admin/videos");
    xhr.upload.onprogress = (ev) => ev.lengthComputable && setProgress(Math.round((ev.loaded / ev.total) * 100));
    xhr.onload = () => {
      setProgress(null);
      const body = JSON.parse(xhr.responseText || "{}");
      if (xhr.status >= 400) return setState({ error: body.error ?? "Errore durante il salvataggio." });
      router.push("/admin/video");
      router.refresh();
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
          <label className="label" htmlFor="durationMinutes">Durata</label>
          <div className="flex items-center gap-2">
            <input id="durationMinutes" name="durationMinutes" type="number" min={0} max={180} className="input w-20" required aria-label="Minuti"
              value={minutes} onChange={(e) => { setMinutes(e.target.value); setDurationHint(null); }} />
            <span className="text-sm text-muted">min</span>
            <input id="durationSeconds" name="durationSeconds" type="number" min={0} max={59} className="input w-20" required aria-label="Secondi"
              value={seconds} onChange={(e) => { setSeconds(e.target.value); setDurationHint(null); }} />
            <span className="text-sm text-muted">s</span>
          </div>
          {durationHint && <p className="mt-1 text-xs text-muted">{durationHint}</p>}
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
            Carica file {(video?.fileName || video?.bunnyId) && <span className="font-normal text-muted">(lascia vuoto per mantenere quello attuale)</span>}
          </label>
          <input id="file" name="file" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={onFileChange} className="block text-sm file:mr-4 file:border-0 file:bg-forest file:text-cream file:px-4 file:py-2 file:font-semibold file:cursor-pointer" />
          <p className="mt-1 text-xs text-muted">MP4, WebM o MOV fino a 1 GB.</p>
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
          <p className="mt-1 text-xs text-muted">{progress < 100 ? `Caricamento ${progress}%` : "Salvataggio…"}</p>
        </div>
      )}

      <button type="submit" className="btn btn-primary" disabled={progress !== null}>
        {video ? "Salva modifiche" : "Pubblica video"}
      </button>
    </form>
  );
}
