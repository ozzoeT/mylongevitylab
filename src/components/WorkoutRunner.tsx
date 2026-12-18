"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { completeWorkout } from "@/app/actions/member";
import { embedSrc, type VideoSource } from "@/lib/video-source";
import { formatClock, formatDuration } from "@/lib/workouts";
import { GrowthRings } from "./Graphics";

export type RunnerStep = {
  key: string;
  title: string;
  description: string;
  durationSec: number;
  restSec: number;
  categoryName: string;
  source: VideoSource;
};

type Phase =
  | { kind: "intro" }
  | { kind: "exercise"; i: number }
  | { kind: "rest"; next: number }
  | { kind: "ready"; next: number }
  | { kind: "done"; elapsedSec: number };

const EXTRA_REST_SEC = 15;

export function WorkoutRunner({ workoutId, steps }: { workoutId: string; steps: RunnerStep[] }) {
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const [paused, setPaused] = useState(false);
  // Countdown: `deadline` is set while it runs, `left`/`total` drive the display (also for file videos).
  const [deadline, setDeadline] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const [total, setTotal] = useState(0);
  const [auto, setAuto] = useState(true);
  const [sound, setSound] = useState(true);
  const [saving, startSaving] = useTransition();
  const [saved, setSaved] = useState(false);
  // Bumped on every exercise start so re-selecting the same step remounts its player from the beginning.
  const [runId, setRunId] = useState(0);
  // Immersive mode: the stage (video + HUD) fills the screen, via the Fullscreen API when available, CSS otherwise (iPhone).
  const [immersive, setImmersive] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const startedAtRef = useRef(0);
  const lastBeepRef = useRef("");

  const running = phase.kind === "exercise" || phase.kind === "rest" || phase.kind === "ready";
  const current = phase.kind === "exercise" ? steps[phase.i] : null;
  const isFileVideo = current?.source.kind === "file";

  function beep(freq: number, ms: number) {
    const ctx = audioRef.current;
    if (!sound || !ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.02);
  }

  async function keepAwake() {
    try {
      if ("wakeLock" in navigator && !wakeRef.current) {
        wakeRef.current = await navigator.wakeLock.request("screen");
        wakeRef.current.addEventListener("release", () => (wakeRef.current = null));
      }
    } catch {
      // Not supported or denied: the workout still works, the screen may just dim.
    }
  }

  function releaseAwake() {
    wakeRef.current?.release().catch(() => {});
    wakeRef.current = null;
  }

  function runCountdown(sec: number) {
    setTotal(sec);
    setLeft(sec);
    setPaused(false);
    setDeadline(Date.now() + sec * 1000);
  }

  function startExercise(i: number) {
    const step = steps[i];
    setRunId((n) => n + 1);
    setPhase({ kind: "exercise", i });
    setPaused(false);
    if (step.source.kind === "file") {
      // Timing comes from the video element itself.
      setDeadline(null);
      setTotal(step.durationSec);
      setLeft(step.durationSec);
    } else {
      runCountdown(step.durationSec);
    }
  }

  function finish() {
    setDeadline(null);
    setPhase({ kind: "done", elapsedSec: (Date.now() - startedAtRef.current) / 1000 });
    releaseAwake();
    beep(990, 600);
    startSaving(async () => {
      await completeWorkout(workoutId);
      setSaved(true);
    });
  }

  function finishExercise(i: number) {
    if (i >= steps.length - 1) return finish();
    const rest = steps[i].restSec;
    if (rest > 0) {
      setPhase({ kind: "rest", next: i + 1 });
      runCountdown(rest);
      beep(520, 250);
    } else {
      startExercise(i + 1);
    }
  }

  function afterRest(next: number) {
    if (auto) {
      beep(990, 350);
      startExercise(next);
    } else {
      setDeadline(null);
      setPhase({ kind: "ready", next });
      beep(990, 350);
    }
  }

  function start() {
    try {
      audioRef.current ??= new AudioContext();
      void audioRef.current.resume();
    } catch {
      audioRef.current = null;
    }
    startedAtRef.current = Date.now();
    setSaved(false);
    void keepAwake();
    startExercise(0);
    rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function stop() {
    if (!window.confirm("Vuoi interrompere l'allenamento? I progressi di questa sessione non verranno salvati.")) return;
    setDeadline(null);
    setPhase({ kind: "intro" });
    releaseAwake();
  }

  function embedCommand(action: "play" | "pause") {
    const win = iframeRef.current?.contentWindow;
    if (!win || !current) return;
    if (current.source.kind === "youtube") {
      win.postMessage(JSON.stringify({ event: "command", func: action === "play" ? "playVideo" : "pauseVideo", args: [] }), "*");
    } else if (current.source.kind === "vimeo") {
      win.postMessage(JSON.stringify({ method: action }), "*");
    }
  }

  function pauseTimer() {
    if (paused || deadline === null) return;
    setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    setDeadline(null);
    setPaused(true);
  }

  function resumeTimer() {
    if (!paused || left <= 0) return;
    setDeadline(Date.now() + left * 1000);
    setPaused(false);
  }

  function togglePause() {
    if (isFileVideo) {
      const v = videoRef.current;
      if (v) void (v.paused ? v.play().catch(() => {}) : v.pause());
      return;
    }
    if (paused) {
      resumeTimer();
      embedCommand("play");
    } else {
      pauseTimer();
      embedCommand("pause");
    }
  }

  function skip() {
    if (phase.kind === "exercise") finishExercise(phase.i);
    else if (phase.kind === "rest" || phase.kind === "ready") startExercise(phase.next);
  }

  function previous() {
    if (phase.kind === "exercise" && phase.i > 0) startExercise(phase.i - 1);
    else if (phase.kind === "rest" || phase.kind === "ready") startExercise(phase.next - 1);
  }

  function addRest() {
    setTotal((t) => t + EXTRA_REST_SEC);
    if (deadline !== null) setDeadline(deadline + EXTRA_REST_SEC * 1000);
    else setLeft((l) => l + EXTRA_REST_SEC);
  }

  async function enterImmersive() {
    setImmersive(true);
    const el = stageRef.current;
    if (!el || !document.fullscreenEnabled || document.fullscreenElement) return;
    try {
      await el.requestFullscreen({ navigationUI: "hide" });
      // Phones: turn to landscape when the browser allows it.
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape").catch(() => {});
    } catch {
      // Fullscreen refused: the CSS overlay still covers the page.
    }
  }

  function exitImmersive() {
    setImmersive(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }

  function toggleImmersive() {
    if (immersive) exitImmersive();
    else void enterImmersive();
  }

  function onTimeUp() {
    if (phase.kind === "exercise") finishExercise(phase.i);
    else if (phase.kind === "rest") afterRest(phase.next);
  }

  // Long-lived listeners call the latest closures through this ref.
  const handlers = useRef({ onTimeUp, togglePause, skip, pauseTimer, resumeTimer, finishExercise, keepAwake, toggleImmersive, exitImmersive });
  handlers.current = { onTimeUp, togglePause, skip, pauseTimer, resumeTimer, finishExercise, keepAwake, toggleImmersive, exitImmersive };

  // Deadline-based countdown: stays accurate even if the tab throttles timers.
  useEffect(() => {
    if (deadline === null) return;
    let fired = false;
    const tick = () => {
      const l = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(l);
      if (l === 0 && !fired) {
        fired = true;
        setDeadline(null);
        handlers.current.onTimeUp();
      }
    };
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [deadline]);

  // Count-down beeps for the last three seconds of rests and timed exercises.
  useEffect(() => {
    if (deadline === null || left < 1 || left > 3) return;
    const key = `${phase.kind}-${phase.kind === "exercise" ? phase.i : phase.kind === "rest" ? phase.next : ""}-${left}`;
    if (lastBeepRef.current === key) return;
    lastBeepRef.current = key;
    beep(660, 120);
  });

  // Start each uploaded video automatically; browsers that block autoplay leave it paused for a tap.
  useEffect(() => {
    if (phase.kind !== "exercise" || !isFileVideo) return;
    videoRef.current?.play().catch(() => setPaused(true));
  }, [phase, isFileVideo]);

  // YouTube / Vimeo report play, pause and end through postMessage.
  useEffect(() => {
    if (phase.kind !== "exercise" || !current || (current.source.kind !== "youtube" && current.source.kind !== "vimeo")) return;
    const provider = current.source.kind;
    const index = phase.i;
    function onMessage(e: MessageEvent) {
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      let d = e.data;
      if (typeof d === "string") {
        try {
          d = JSON.parse(d);
        } catch {
          return;
        }
      }
      if (!d || typeof d !== "object") return;
      if (provider === "vimeo" && d.event === "ready") subscribeVimeo();
      const state = d.event === "onStateChange" ? d.info : d.event === "infoDelivery" ? d.info?.playerState : undefined;
      if (state === 0 || d.event === "ended") handlers.current.finishExercise(index);
      else if (state === 2 || d.event === "pause") handlers.current.pauseTimer();
      else if (state === 1 || d.event === "play") handlers.current.resumeTimer();
    }
    function subscribeVimeo() {
      for (const value of ["play", "pause", "ended"]) {
        iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ method: "addEventListener", value }), "*");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [phase, current]);

  function onIframeLoad() {
    const win = iframeRef.current?.contentWindow;
    if (!win || !current) return;
    if (current.source.kind === "youtube") {
      win.postMessage(JSON.stringify({ event: "listening", id: workoutId, channel: "widget" }), "*");
      win.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"] }), "*");
    } else if (current.source.kind === "vimeo") {
      for (const value of ["play", "pause", "ended"]) win.postMessage(JSON.stringify({ method: "addEventListener", value }), "*");
    }
  }

  // Keyboard: space = pause/resume, right arrow = next.
  useEffect(() => {
    if (!running) return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, button, video, iframe")) return;
      if (e.code === "Space") {
        e.preventDefault();
        handlers.current.togglePause();
      } else if (e.code === "ArrowRight") {
        handlers.current.skip();
      } else if (e.code === "KeyF") {
        handlers.current.toggleImmersive();
      } else if (e.code === "Escape") {
        // Only reaches here in the CSS fallback: real fullscreen handles Esc itself.
        handlers.current.exitImmersive();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running]);

  // The screen wake lock is dropped when the tab is hidden: take it again on return.
  useEffect(() => {
    if (!running) return;
    const onVisible = () => document.visibilityState === "visible" && void handlers.current.keepAwake();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [running]);

  useEffect(() => () => releaseAwake(), []);

  // Leaving fullscreen from the browser (Esc, back gesture) also leaves immersive mode.
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) {
        setImmersive(false);
        (screen.orientation as ScreenOrientation & { unlock?: () => void }).unlock?.();
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Immersive mode ends with the workout; while on, the page behind does not scroll and the total clock ticks.
  useEffect(() => {
    if (!immersive) return;
    if (!running) return handlers.current.exitImmersive();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      document.body.style.overflow = overflow;
      clearInterval(t);
    };
  }, [immersive, running]);

  const currentIndex = phase.kind === "exercise" ? phase.i : phase.kind === "rest" || phase.kind === "ready" ? phase.next : -1;
  const fraction = total > 0 ? Math.min(1, Math.max(0, 1 - left / total)) : 0;
  const segmentFill = (k: number) => (k < currentIndex ? 1 : k === currentIndex && phase.kind === "exercise" ? fraction : 0);

  if (phase.kind === "intro") {
    return (
      <div ref={rootRef} className="scroll-mt-6">
        <ol className="border-t border-ink">
          {steps.map((s, i) => (
            <li key={s.key} className="grid grid-cols-[3rem_1fr_auto] gap-4 items-baseline border-b border-sand py-4">
              <span className="font-serif text-xl text-clay">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block font-semibold">{s.title}</span>
                <span className="text-xs text-muted uppercase tracking-wider font-semibold">{s.categoryName}</span>
              </span>
              <span className="text-sm text-right">
                {formatDuration(s.durationSec)}
                {i < steps.length - 1 && s.restSec > 0 && <span className="block text-xs text-muted">poi {s.restSec} s di riposo</span>}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <button type="button" className="btn btn-clay" onClick={start}>
            ▶ Inizia l&apos;allenamento
          </button>
          <Settings auto={auto} setAuto={setAuto} sound={sound} setSound={setSound} />
        </div>
        <p className="mt-4 text-xs text-muted">
          Il player avvia ogni video, poi il timer di riposo e ti porta da solo all&apos;esercizio successivo. Barra spaziatrice per mettere in
          pausa, freccia → per saltare, F per lo schermo intero.
        </p>
      </div>
    );
  }

  if (phase.kind === "done") {
    return (
      <div ref={rootRef} className="scroll-mt-6 relative overflow-hidden bg-forest text-cream px-8 py-16 md:px-14 text-center">
        <GrowthRings className="absolute inset-0 h-full w-full opacity-15" />
        <div className="relative">
          <p className="eyebrow !text-clay-soft">Allenamento completato</p>
          <p className="mt-5 font-serif text-5xl md:text-6xl">Ottimo lavoro.</p>
          <p className="mt-5 text-cream/80">
            {steps.length} esercizi in {formatClock(phase.elapsedSec)}. {saving ? "Salvo i progressi…" : saved ? "Progressi salvati ✓" : ""}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/area/allenamenti" className="btn btn-clay">Altri allenamenti</Link>
            <button type="button" className="btn btn-ghost text-cream" onClick={() => setPhase({ kind: "intro" })}>
              Ripeti
            </button>
          </div>
        </div>
      </div>
    );
  }

  const next = phase.kind === "exercise" ? steps[phase.i + 1] : steps[phase.next];

  return (
    <div ref={rootRef} className="scroll-mt-6">
      <Segments steps={steps} fill={segmentFill} track="bg-sand" bar="bg-clay" />

      <div className="mt-6 grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div>
          {/* The stage keeps the player in place when going fullscreen, so the video does not restart. */}
          <div ref={stageRef} className={immersive ? "fixed inset-0 z-[100] bg-ink" : "relative"}>
          {phase.kind === "exercise" && current ? (
            <ExerciseMedia
              step={current}
              stepKey={`${runId}-${current.key}`}
              videoRef={videoRef}
              iframeRef={iframeRef}
              onIframeLoad={onIframeLoad}
              immersive={immersive}
              left={left}
              paused={paused}
              onVideoTime={(v) => {
                if (!Number.isFinite(v.duration)) return;
                setTotal(Math.round(v.duration));
                setLeft(Math.ceil(v.duration - v.currentTime));
              }}
              onVideoPlay={() => setPaused(false)}
              onVideoPause={() => setPaused(true)}
              onVideoEnded={() => finishExercise(phase.i)}
            />
          ) : (
            <RestPanel
              title={phase.kind === "rest" ? "Riposo" : "Pronto?"}
              left={left}
              fraction={fraction}
              waiting={phase.kind === "ready"}
              nextTitle={next?.title}
              nextMeta={next ? `${next.categoryName} · ${formatDuration(next.durationSec)}` : ""}
              onStart={() => phase.kind === "ready" && startExercise(phase.next)}
              immersive={immersive}
            />
          )}
          {immersive && (
            <div className="pointer-events-none absolute inset-x-0 top-0 bg-linear-to-b from-ink/85 via-ink/45 to-transparent px-4 pt-3 pb-12 text-cream sm:px-6 sm:pt-4">
              <Segments steps={steps} fill={segmentFill} track="bg-cream/25" bar="bg-clay-soft" />
              <div className="mt-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-clay-soft">
                    {phase.kind === "exercise" ? `Esercizio ${phase.i + 1} di ${steps.length}` : phase.kind === "rest" ? "Riposo" : `Prossimo: ${phase.next + 1} di ${steps.length}`}
                  </p>
                  <p className="mt-1 truncate font-serif text-lg sm:text-2xl">{phase.kind === "exercise" ? current?.title : next?.title}</p>
                </div>
                <div className="flex shrink-0 items-start gap-4 sm:gap-6">
                  <div className="text-right">
                    {phase.kind !== "ready" && (
                      <p className="font-serif text-3xl leading-none tabular-nums sm:text-4xl">
                        {formatClock(left)}
                        {paused && <span className="ml-2 align-middle font-sans text-[0.6rem] font-bold uppercase tracking-wider text-cream/70">pausa</span>}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs tabular-nums text-cream/70">Totale {formatClock((now - startedAtRef.current) / 1000)}</p>
                  </div>
                  <div className="pointer-events-auto flex gap-1.5">
                    {phase.kind !== "ready" && (
                      <HudButton label={paused ? "Riprendi" : "Pausa"} onClick={togglePause}>{paused ? "▶" : "❚❚"}</HudButton>
                    )}
                    <HudButton label={phase.kind === "exercise" ? (phase.i === steps.length - 1 ? "Concludi" : "Avanti") : "Salta riposo"} onClick={skip}>
                      →
                    </HudButton>
                    <HudButton label="Esci da schermo intero" onClick={exitImmersive}>✕</HudButton>
                  </div>
                </div>
              </div>
            </div>
          )}
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">
                {phase.kind === "exercise" ? `Esercizio ${phase.i + 1} di ${steps.length} · ${current?.categoryName}` : `Prossimo: esercizio ${phase.next + 1} di ${steps.length}`}
              </p>
              <h2 className="mt-2 text-3xl text-forest">{phase.kind === "exercise" ? current?.title : next?.title}</h2>
            </div>
            {phase.kind !== "ready" && (
              <p className="font-serif text-4xl text-clay tabular-nums" aria-live="off">
                {formatClock(left)}
                {paused && <span className="ml-2 align-middle text-xs font-sans font-bold uppercase tracking-wider text-muted">in pausa</span>}
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="btn btn-ghost text-forest" onClick={previous} disabled={phase.kind === "exercise" && phase.i === 0}>
              ← Indietro
            </button>
            {phase.kind !== "ready" && (
              <button type="button" className="btn btn-primary min-w-36" onClick={togglePause}>
                {paused ? "▶ Riprendi" : "❚❚ Pausa"}
              </button>
            )}
            {phase.kind === "rest" && (
              <button type="button" className="btn btn-ghost text-forest" onClick={addRest}>
                +{EXTRA_REST_SEC} s
              </button>
            )}
            <button type="button" className="btn btn-clay" onClick={skip}>
              {phase.kind === "exercise" ? (phase.i === steps.length - 1 ? "Concludi ✓" : "Avanti →") : "Salta riposo →"}
            </button>
            <button type="button" className="btn btn-ghost text-forest" onClick={() => void enterImmersive()} title="Schermo intero (F)">
              ⛶ Schermo intero
            </button>
            <button type="button" className="ml-auto text-sm text-muted underline underline-offset-4 hover:text-clay cursor-pointer" onClick={stop}>
              Interrompi
            </button>
          </div>

          {phase.kind === "exercise" && current?.description && (
            <p className="mt-8 border-l-2 border-clay pl-4 text-ink/80 leading-relaxed whitespace-pre-line">{current.description}</p>
          )}
        </div>

        <aside className="panel p-5 h-fit">
          <p className="eyebrow mb-3">Scaletta</p>
          <ol className="space-y-1">
            {steps.map((s, k) => {
              const active = k === currentIndex;
              return (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => startExercise(k)}
                    className={`w-full text-left grid grid-cols-[2rem_1fr_auto] gap-2 items-baseline px-2 py-2 text-sm cursor-pointer ${
                      active ? "bg-sage-soft font-semibold" : k < currentIndex ? "text-muted line-through decoration-sand" : "hover:bg-cream"
                    }`}
                    aria-current={active ? "step" : undefined}
                  >
                    <span className="font-serif text-clay">{String(k + 1).padStart(2, "0")}</span>
                    <span>{s.title}</span>
                    <span className="text-xs text-muted no-underline">{formatClock(s.durationSec)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 border-t border-sand pt-4">
            <Settings auto={auto} setAuto={setAuto} sound={sound} setSound={setSound} />
          </div>
        </aside>
      </div>
    </div>
  );
}

function Segments({ steps, fill, track, bar }: { steps: RunnerStep[]; fill: (k: number) => number; track: string; bar: string }) {
  return (
    <div className="flex gap-1.5" aria-hidden>
      {steps.map((s, k) => (
        <div key={s.key} className={`h-1.5 flex-1 ${track}`}>
          <div className={`h-full ${bar} transition-[width] duration-300`} style={{ width: `${fill(k) * 100}%` }} />
        </div>
      ))}
    </div>
  );
}

function HudButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-cream/15 text-sm text-cream backdrop-blur-sm hover:bg-cream/30 sm:h-11 sm:w-11"
    >
      {children}
    </button>
  );
}

function Settings({ auto, setAuto, sound, setSound }: { auto: boolean; setAuto: (v: boolean) => void; sound: boolean; setSound: (v: boolean) => void }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" className="accent-forest h-4 w-4" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
        Passa da solo all&apos;esercizio successivo
      </label>
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" className="accent-forest h-4 w-4" checked={sound} onChange={(e) => setSound(e.target.checked)} />
        Segnali acustici
      </label>
    </div>
  );
}

function ExerciseMedia({
  step,
  stepKey,
  videoRef,
  iframeRef,
  onIframeLoad,
  immersive,
  left,
  paused,
  onVideoTime,
  onVideoPlay,
  onVideoPause,
  onVideoEnded,
}: {
  step: RunnerStep;
  stepKey: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  onIframeLoad: () => void;
  immersive: boolean;
  left: number;
  paused: boolean;
  onVideoTime: (v: HTMLVideoElement) => void;
  onVideoPlay: () => void;
  onVideoPause: () => void;
  onVideoEnded: () => void;
}) {
  if (step.source.kind === "file") {
    return (
      <video
        key={stepKey}
        ref={videoRef}
        src={step.source.src}
        controls
        playsInline
        preload="auto"
        controlsList="nodownload nofullscreen"
        disablePictureInPicture
        className={immersive ? "absolute inset-0 h-full w-full object-contain bg-ink" : "w-full aspect-video bg-ink"}
        onLoadedMetadata={(e) => onVideoTime(e.currentTarget)}
        onTimeUpdate={(e) => onVideoTime(e.currentTarget)}
        onPlay={onVideoPlay}
        onPause={onVideoPause}
        onEnded={onVideoEnded}
      />
    );
  }
  const embed = embedSrc(step.source, true);
  if (embed) {
    return (
      <iframe
        key={stepKey}
        ref={iframeRef}
        src={embed}
        title={step.title}
        onLoad={onIframeLoad}
        className={immersive ? "absolute inset-0 h-full w-full bg-ink" : "w-full aspect-video bg-ink"}
        // No player fullscreen here: ours keeps the workout progress and timer on screen.
        allow="accelerometer; autoplay; encrypted-media; gyroscope"
      />
    );
  }
  return (
    <div className={`${immersive ? "absolute inset-0" : "relative w-full aspect-[4/3] sm:aspect-video"} bg-forest text-cream overflow-hidden flex flex-col items-center justify-center text-center p-6`}>
      <GrowthRings className="absolute inset-0 h-full w-full opacity-20" />
      <p className="relative eyebrow !text-clay-soft">Video in preparazione · segui il timer</p>
      <p className={`relative mt-4 font-serif text-6xl sm:text-7xl md:text-8xl tabular-nums ${paused ? "opacity-50" : ""}`}>{formatClock(left)}</p>
      <p className="relative mt-3 font-serif text-xl sm:text-2xl italic">{step.title}</p>
    </div>
  );
}

function RestPanel({
  title,
  left,
  fraction,
  waiting,
  nextTitle,
  nextMeta,
  onStart,
  immersive,
}: {
  title: string;
  left: number;
  fraction: number;
  waiting: boolean;
  nextTitle?: string;
  nextMeta: string;
  onStart: () => void;
  immersive: boolean;
}) {
  const r = 88;
  const c = 2 * Math.PI * r;
  return (
    <div className={`${immersive ? "absolute inset-0 pt-16" : "relative w-full aspect-[4/3] sm:aspect-video"} bg-forest text-cream overflow-hidden flex items-center justify-center`}>
      <GrowthRings className="absolute inset-0 h-full w-full opacity-15" />
      <div className="relative flex flex-col items-center text-center px-6">
        {waiting ? (
          <>
            <p className="eyebrow !text-clay-soft">{title}</p>
            <p className="mt-4 font-serif text-3xl md:text-4xl">{nextTitle}</p>
            <p className="mt-2 text-sm text-cream/70">{nextMeta}</p>
            <button type="button" className="btn btn-clay mt-8" onClick={onStart}>▶ Avvia esercizio</button>
          </>
        ) : (
          <>
            <div className="relative h-32 w-32 sm:h-36 sm:w-36 md:h-48 md:w-48">
              <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden>
                <circle cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="6" />
                <circle
                  cx="100"
                  cy="100"
                  r={r}
                  fill="none"
                  stroke="var(--color-clay-soft)"
                  strokeWidth="6"
                  strokeDasharray={c}
                  strokeDashoffset={c * fraction}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <span className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="eyebrow !text-clay-soft">{title}</span>
                <span className="font-serif text-5xl md:text-6xl tabular-nums">{left}</span>
              </span>
            </div>
            {nextTitle && (
              <p className="mt-5 text-sm text-cream/80">
                Prossimo: <span className="font-semibold text-cream">{nextTitle}</span>
                <span className="block text-xs text-cream/60">{nextMeta}</span>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
