import type { Questionnaire, Video, Workout } from "./db";
import type { FitnessLevel, Level } from "./options";

export type ResolvedStep = { video: Video; restSec: number };

/** Turns workout steps into playable videos, skipping deleted or (for members) unpublished ones. */
export function resolveSteps(workout: Workout, videos: Video[], includeDrafts = false): ResolvedStep[] {
  const byId = new Map(videos.map((v) => [v.id, v]));
  return workout.steps.flatMap((s) => {
    const video = byId.get(s.videoId);
    return video && (video.published || includeDrafts) ? [{ video, restSec: s.restSec }] : [];
  });
}

/** Total time in seconds: every exercise plus the rests between them (the rest after the last one is not counted). */
export function totalSeconds(steps: { video: Pick<Video, "durationSec">; restSec: number }[]) {
  return steps.reduce((sum, s, i) => sum + s.video.durationSec + (i < steps.length - 1 ? s.restSec : 0), 0);
}

/** Human length of an exercise: "45 s", "8 min", "1 min 30 s". */
export function formatDuration(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (!m) return `${r} s`;
  return r ? `${m} min ${r} s` : `${m} min`;
}

export function formatClock(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

const TARGET_LEVEL: Record<FitnessLevel, number> = { sedentario: 0, attivo: 0.5, allenato: 1, agonista: 2 };
const LEVEL_INDEX: Record<Level, number> = { base: 0, intermedio: 1, avanzato: 2 };

/** Best guided workout for a questionnaire: matching goal and level, never containing exercises to avoid. */
export function recommendWorkout(workouts: Workout[], videos: Video[], q: Questionnaire): Workout | null {
  let best: { workout: Workout; score: number } | null = null;
  for (const workout of workouts) {
    if (!workout.published) continue;
    const steps = resolveSteps(workout, videos);
    if (steps.length < 2) continue;
    if (steps.some((s) => s.video.avoidFor.some((l) => q.limitations.includes(l)))) continue;

    let score = workout.goals[0] === q.goal ? 4 : workout.goals.includes(q.goal) ? 2 : 0;
    const gap = LEVEL_INDEX[workout.level] - TARGET_LEVEL[q.fitness];
    if (gap > 1) continue;
    score += Math.abs(gap) <= 0.5 ? 2 : gap > 0 ? -1 : 0;
    if (!best || score > best.score) best = { workout, score };
  }
  return best && best.score > 0 ? best.workout : null;
}
