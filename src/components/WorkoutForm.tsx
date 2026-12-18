"use client";

import { useActionState, useRef, useState } from "react";
import { saveWorkout } from "@/app/actions/admin";
import { GOALS, LEVELS } from "@/lib/options";
import type { Workout } from "@/lib/db";
import { formatClock, formatDuration, totalSeconds } from "@/lib/workouts";
import { FormMessage, SubmitButton } from "./Form";

export type PickableVideo = { id: string; title: string; durationSec: number; categoryName: string; published: boolean };

type Row = { uid: number; videoId: string; restSec: number };

export function WorkoutForm({ videos, workout }: { videos: PickableVideo[]; workout?: Workout }) {
  const [state, action] = useActionState(saveWorkout, undefined);
  const byId = new Map(videos.map((v) => [v.id, v]));
  const uid = useRef(0);
  const [rows, setRows] = useState<Row[]>(() =>
    (workout?.steps ?? []).filter((s) => byId.has(s.videoId)).map((s) => ({ uid: uid.current++, ...s })),
  );
  const [defaultRest, setDefaultRest] = useState(workout?.steps[0]?.restSec ?? 30);
  const [picked, setPicked] = useState(videos[0]?.id ?? "");

  const groups = [...new Set(videos.map((v) => v.categoryName))];
  const timed = rows.flatMap((r) => {
    const v = byId.get(r.videoId);
    return v ? [{ video: v, restSec: r.restSec }] : [];
  });

  function add() {
    if (!picked) return;
    setRows((rs) => [...rs, { uid: uid.current++, videoId: picked, restSec: defaultRest }]);
  }
  function move(i: number, dir: -1 | 1) {
    setRows((rs) => {
      const j = i + dir;
      if (j < 0 || j >= rs.length) return rs;
      const copy = [...rs];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }
  const update = (i: number, restSec: number) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, restSec } : r)));
  const remove = (i: number) => setRows((rs) => rs.filter((_, k) => k !== i));

  return (
    <form action={action} className="space-y-7">
      <FormMessage state={state} />
      {workout && <input type="hidden" name="id" value={workout.id} />}
      <div>
        <label className="label" htmlFor="title">Titolo</label>
        <input id="title" name="title" className="input" required minLength={3} defaultValue={workout?.title} />
      </div>
      <div>
        <label className="label" htmlFor="description">Descrizione</label>
        <textarea id="description" name="description" rows={3} className="input" defaultValue={workout?.description}
          placeholder="A chi è rivolto, cosa allena, attrezzatura necessaria…" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="level">Livello</label>
          <select id="level" name="level" className="input" required defaultValue={workout?.level ?? "base"}>
            {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="primaryGoal">Obiettivo principale</label>
          <select id="primaryGoal" name="primaryGoal" className="input" required defaultValue={workout?.goals[0]}>
            {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <p className="label">Altri obiettivi</p>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <label key={g.value} className="choice !py-2 !px-3 text-sm">
              <input type="checkbox" name="goals" value={g.value} defaultChecked={workout?.goals.slice(1).includes(g.value)} />
              {g.label}
            </label>
          ))}
        </div>
      </div>

      <fieldset className="panel p-5 space-y-5">
        <legend className="eyebrow px-2">Sequenza degli esercizi</legend>
        <div className="grid gap-3 sm:grid-cols-[1fr_9rem_auto] items-end">
          <div>
            <label className="label" htmlFor="picker">Video</label>
            <select id="picker" className="input" value={picked} onChange={(e) => setPicked(e.target.value)}>
              {groups.map((g) => (
                <optgroup key={g} label={g}>
                  {videos.filter((v) => v.categoryName === g).map((v) => (
                    <option key={v.id} value={v.id}>{v.title} · {formatDuration(v.durationSec)}{v.published ? "" : " (bozza)"}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="defaultRest">Riposo dopo (s)</label>
            <input id="defaultRest" type="number" min={0} max={600} step={5} className="input" value={defaultRest}
              onChange={(e) => setDefaultRest(Math.max(0, Number(e.target.value) || 0))} />
          </div>
          <button type="button" className="btn btn-primary" onClick={add} disabled={!picked}>+ Aggiungi</button>
        </div>

        {rows.length === 0 ? (
          <p className="text-sm text-muted">Aggiungi almeno due video: verranno riprodotti in quest&apos;ordine, con il riposo indicato tra uno e l&apos;altro.</p>
        ) : (
          <ol className="border-t border-ink">
            {rows.map((r, i) => {
              const v = byId.get(r.videoId)!;
              const last = i === rows.length - 1;
              return (
                <li key={r.uid} className="grid grid-cols-[2rem_1fr_auto] sm:grid-cols-[2rem_1fr_8rem_auto] gap-3 items-center border-b border-sand py-3 text-sm">
                  <input type="hidden" name="stepVideo" value={r.videoId} />
                  <span className="font-serif text-lg text-clay">{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <span className="font-semibold block">{v.title}</span>
                    <span className="text-xs text-muted">{v.categoryName} · {formatDuration(v.durationSec)}{v.published ? "" : " · bozza, visibile solo a te"}</span>
                  </span>
                  <label className="flex items-center gap-2 col-start-2 sm:col-start-auto">
                    <input type="number" name="stepRest" min={0} max={600} step={5} className="input !py-1.5 !px-2 w-20"
                      value={r.restSec} onChange={(e) => update(i, Math.max(0, Number(e.target.value) || 0))}
                      aria-label={`Riposo dopo ${v.title}`} />
                    <span className={`text-xs whitespace-nowrap ${last ? "text-muted/60" : "text-muted"}`}>s {last ? "(fine)" : "riposo"}</span>
                  </label>
                  <span className="flex gap-1 row-start-1 col-start-3 sm:row-auto sm:col-auto">
                    <button type="button" className="tag cursor-pointer" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Sposta su">↑</button>
                    <button type="button" className="tag cursor-pointer" onClick={() => move(i, 1)} disabled={last} aria-label="Sposta giù">↓</button>
                    <button type="button" className="tag cursor-pointer !text-clay-dark" onClick={() => remove(i)} aria-label="Rimuovi">✕</button>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        <div className="flex flex-wrap justify-between gap-3 text-sm">
          <span className="text-muted">
            {rows.length} esercizi · durata totale circa <strong className="text-ink">{formatClock(totalSeconds(timed))}</strong>
          </span>
          {rows.length > 1 && (
            <button type="button" className="link cursor-pointer" onClick={() => setRows((rs) => rs.map((r) => ({ ...r, restSec: defaultRest })))}>
              Imposta {defaultRest} s di riposo per tutti
            </button>
          )}
        </div>
      </fieldset>

      <label className="flex items-center gap-3 text-sm font-semibold">
        <input type="checkbox" name="published" defaultChecked={workout?.published ?? true} className="accent-forest h-4 w-4" />
        Pubblicato e visibile agli iscritti
      </label>

      <SubmitButton pendingText="Salvataggio…">{workout ? "Salva modifiche" : "Crea allenamento"}</SubmitButton>
    </form>
  );
}
