import type { Category, Questionnaire, Video } from "./db";
import { ageGroupFor, type FitnessLevel, type Level } from "./options";

const TARGET_LEVEL: Record<FitnessLevel, number> = { sedentario: 0, attivo: 0.5, allenato: 1, agonista: 2 };
const LEVEL_INDEX: Record<Level, number> = { base: 0, intermedio: 1, avanzato: 2 };

export function scoreVideo(video: Video, category: Category | undefined, q: Questionnaire): number {
  if (video.avoidFor.some((l) => q.limitations.includes(l))) return -Infinity;

  let score = 0;
  if (video.goals[0] === q.goal) score += 4;
  else if (video.goals.includes(q.goal)) score += 3;
  if (category?.goals[0] === q.goal) score += 2;
  else if (category?.goals.includes(q.goal)) score += 1;

  const gap = LEVEL_INDEX[video.level] - TARGET_LEVEL[q.fitness];
  if (gap > 1) score -= 5;
  else if (gap > 0.5) score -= 2;
  else if (Math.abs(gap) <= 0.5) score += 3;
  else score += 1;

  const age = ageGroupFor(q.age);
  if (video.ageGroups.length === 0 || video.ageGroups.includes(age)) score += 1;
  else score -= 2;

  // Aerobic work is a longevity pillar: nudge it for people who don't do any yet.
  if (!q.doesCardio && video.goals.includes("resistenza")) score += 1;
  if (q.limitations.length > 0 && video.goals.includes("prevenzione")) score += 1;

  return score;
}

export function recommend(videos: Video[], categories: Category[], q: Questionnaire) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const ranked = videos
    .filter((v) => v.published)
    .map((v) => ({ video: v, score: scoreVideo(v, byId.get(v.categoryId), q) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.video.durationMin - b.video.durationMin);

  const categoryScores = new Map<string, number>();
  for (const r of ranked) categoryScores.set(r.video.categoryId, (categoryScores.get(r.video.categoryId) ?? 0) + r.score);
  const primary =
    categories.find((c) => c.goals[0] === q.goal) ??
    [...categoryScores.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => byId.get(id))[0] ??
    null;

  const sessionLength = q.frequency === "2" ? 6 : q.frequency === "3" ? 8 : 10;
  return { primaryCategory: primary, path: ranked.slice(0, sessionLength).map((r) => r.video) };
}
