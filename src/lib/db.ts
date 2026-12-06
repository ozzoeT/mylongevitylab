import "server-only";
import path from "node:path";
import { connection } from "next/server";
import type { AgeGroup, FitnessLevel, Goal, Level, Limitation } from "./options";
import { buildSeed } from "./seed";
import { hashPassword } from "./password";
import { sqlClient, type Sql } from "./sql";

// Data access for the whole app. Postgres (Neon) when DATABASE_URL is set, embedded PGlite otherwise:
// pages and actions only use the functions exported here, never SQL directly.

export type Role = "ADMIN" | "MEMBER";
export type SubscriptionStatus = "NONE" | "ACTIVE" | "CANCELED";

export interface Questionnaire {
  age: number;
  fitness: FitnessLevel;
  goal: Goal;
  frequency: string;
  limitations: Limitation[];
  doesCardio: boolean;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
  trialEndsAt: string;
  subscription: {
    status: SubscriptionStatus;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  };
  questionnaire: Questionnaire | null;
  completedVideoIds: string[];
  /** Guided workouts finished by the member. */
  workoutLog?: { workoutId: string; completedAt: string }[];
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  goals: Goal[];
  order: number;
}

/** Processing state of a video hosted on Bunny Stream. */
export type BunnyStatus = "uploading" | "processing" | "ready" | "failed";

export interface Video {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  level: Level;
  ageGroups: AgeGroup[];
  goals: Goal[];
  avoidFor: Limitation[];
  durationMin: number;
  /** File on the server's own disk (local development without Bunny). */
  fileName: string | null;
  /** Bunny Stream video id (guid) and its processing state. */
  bunnyId: string | null;
  bunnyStatus: BunnyStatus | null;
  externalUrl: string | null;
  published: boolean;
  createdAt: string;
}

export interface WorkoutStep {
  videoId: string;
  /** Rest after this exercise, before the next one starts. */
  restSec: number;
}

export interface Workout {
  id: string;
  slug: string;
  title: string;
  description: string;
  level: Level;
  goals: Goal[];
  steps: WorkoutStep[];
  published: boolean;
  createdAt: string;
}

export interface Payment {
  id: string;
  userId: string;
  amountEur: number;
  createdAt: string;
  cardLast4: string;
  status: "PAID";
}

export interface Data {
  users: User[];
  categories: Category[];
  videos: Video[];
  workouts: Workout[];
  payments: Payment[];
}

/** Local uploads, used only when Bunny Stream is not configured (development). */
export const VIDEO_DIR = path.join(process.cwd(), "storage", "videos");

// ---------------------------------------------------------------------------------------------------------------------
// Schema and first-run seed

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  trial_ends_at timestamptz NOT NULL,
  sub_status text NOT NULL DEFAULT 'NONE',
  sub_period_end timestamptz,
  sub_cancel_at_period_end boolean NOT NULL DEFAULT false,
  questionnaire jsonb
);
CREATE TABLE IF NOT EXISTS categories (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  goals text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS videos (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category_id text NOT NULL REFERENCES categories(id),
  level text NOT NULL,
  age_groups text[] NOT NULL DEFAULT '{}',
  goals text[] NOT NULL DEFAULT '{}',
  avoid_for text[] NOT NULL DEFAULT '{}',
  duration_min integer NOT NULL,
  file_name text,
  bunny_id text UNIQUE,
  bunny_status text,
  external_url text,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS workouts (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  level text NOT NULL,
  goals text[] NOT NULL DEFAULT '{}',
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS workout_steps (
  workout_id text NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  position integer NOT NULL,
  video_id text NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  rest_sec integer NOT NULL,
  PRIMARY KEY (workout_id, position)
);
CREATE TABLE IF NOT EXISTS completed_videos (
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id text NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, video_id)
);
CREATE TABLE IF NOT EXISTS workout_log (
  id serial PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workout_id text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payments (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  card_last4 text NOT NULL,
  status text NOT NULL
);
CREATE INDEX IF NOT EXISTS videos_category_idx ON videos(category_id);
CREATE INDEX IF NOT EXISTS workout_log_user_idx ON workout_log(user_id);
CREATE INDEX IF NOT EXISTS payments_user_idx ON payments(user_id);
`;

/**
 * Demo content (videos, workouts, demo member) is loaded in development, or in production with SEED_DEMO=1.
 * In production the instructor account comes from ADMIN_EMAIL / ADMIN_PASSWORD, never from the demo credentials.
 */
async function seed(q: Pick<Sql, "query">) {
  const production = process.env.NODE_ENV === "production";
  const withDemo = !production || process.env.SEED_DEMO === "1";
  const data = buildSeed();

  let users = withDemo ? data.users : data.users.filter((u) => u.role === "ADMIN");
  if (production) {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password || password.length < 10) {
      throw new Error("Primo avvio in produzione: imposta ADMIN_EMAIL e ADMIN_PASSWORD (almeno 10 caratteri) per creare l'account istruttore.");
    }
    users = users.map((u) => (u.role === "ADMIN" ? { ...u, email, passwordHash: hashPassword(password), name: process.env.ADMIN_NAME || u.name } : u));
  }

  for (const u of users) await insertUser(q, u);
  for (const c of data.categories) {
    await q.query("INSERT INTO categories (id, slug, name, description, goals, sort_order) VALUES ($1,$2,$3,$4,$5,$6)",
      [c.id, c.slug, c.name, c.description, c.goals, c.order]);
  }
  if (!withDemo) return;
  for (const v of data.videos) await insertVideo(q, v);
  for (const w of data.workouts) await insertWorkout(q, w);
}

let ready: Promise<Sql> | undefined;

/** Connection with schema in place, created (and seeded) on first use. */
async function db(): Promise<Sql> {
  // Database reads make a page dynamic: never prerender stale data at build time.
  await connection().catch(() => {});
  ready ??= (async () => {
    const sql = await sqlClient();
    await sql.exec(SCHEMA);
    const [{ n }] = await sql.query<{ n: number }>("SELECT count(*)::int AS n FROM users");
    if (n === 0) await sql.tx(seed);
    return sql;
  })().catch((e) => {
    ready = undefined;
    throw e;
  });
  return ready;
}

// ---------------------------------------------------------------------------------------------------------------------
// Row mapping

type R = Record<string, unknown>;
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v == null ? null : new Date(String(v)).toISOString());

function toCategory(r: R): Category {
  return { id: r.id as string, slug: r.slug as string, name: r.name as string, description: r.description as string, goals: r.goals as Goal[], order: r.sort_order as number };
}

function toVideo(r: R): Video {
  return {
    id: r.id as string,
    title: r.title as string,
    description: r.description as string,
    categoryId: r.category_id as string,
    level: r.level as Level,
    ageGroups: r.age_groups as AgeGroup[],
    goals: r.goals as Goal[],
    avoidFor: r.avoid_for as Limitation[],
    durationMin: r.duration_min as number,
    fileName: (r.file_name as string) ?? null,
    bunnyId: (r.bunny_id as string) ?? null,
    bunnyStatus: (r.bunny_status as BunnyStatus) ?? null,
    externalUrl: (r.external_url as string) ?? null,
    published: r.published as boolean,
    createdAt: iso(r.created_at)!,
  };
}

function toPayment(r: R): Payment {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    amountEur: (r.amount_cents as number) / 100,
    createdAt: iso(r.created_at)!,
    cardLast4: r.card_last4 as string,
    status: "PAID",
  };
}

async function loadUsers(where: string, params: unknown[]): Promise<User[]> {
  const q = await db();
  const rows = await q.query(`SELECT * FROM users ${where} ORDER BY created_at`, params);
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id as string);
  const [done, log] = await Promise.all([
    q.query("SELECT user_id, video_id FROM completed_videos WHERE user_id = ANY($1) ORDER BY completed_at", [ids]),
    q.query("SELECT user_id, workout_id, completed_at FROM workout_log WHERE user_id = ANY($1) ORDER BY id", [ids]),
  ]);
  return rows.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    email: r.email as string,
    passwordHash: r.password_hash as string,
    role: r.role as Role,
    createdAt: iso(r.created_at)!,
    trialEndsAt: iso(r.trial_ends_at)!,
    subscription: {
      status: r.sub_status as SubscriptionStatus,
      currentPeriodEnd: iso(r.sub_period_end),
      cancelAtPeriodEnd: r.sub_cancel_at_period_end as boolean,
    },
    questionnaire: (r.questionnaire as Questionnaire) ?? null,
    completedVideoIds: done.filter((d) => d.user_id === r.id).map((d) => d.video_id as string),
    workoutLog: log.filter((l) => l.user_id === r.id).map((l) => ({ workoutId: l.workout_id as string, completedAt: iso(l.completed_at)! })),
  }));
}

// ---------------------------------------------------------------------------------------------------------------------
// Reads

export async function listUsers() {
  return loadUsers("", []);
}

export async function getUser(id: string): Promise<User | null> {
  return (await loadUsers("WHERE id = $1", [id]))[0] ?? null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  return (await loadUsers("WHERE email = $1", [email]))[0] ?? null;
}

export async function listCategories(): Promise<Category[]> {
  return (await (await db()).query("SELECT * FROM categories ORDER BY sort_order, name")).map(toCategory);
}

export async function listVideos(): Promise<Video[]> {
  return (await (await db()).query("SELECT * FROM videos ORDER BY created_at, id")).map(toVideo);
}

export async function getVideo(id: string): Promise<Video | null> {
  const [row] = await (await db()).query("SELECT * FROM videos WHERE id = $1", [id]);
  return row ? toVideo(row) : null;
}

export async function getVideoByBunnyId(bunnyId: string): Promise<Video | null> {
  const [row] = await (await db()).query("SELECT * FROM videos WHERE bunny_id = $1", [bunnyId]);
  return row ? toVideo(row) : null;
}

export async function listWorkouts(): Promise<Workout[]> {
  const q = await db();
  const [rows, steps] = await Promise.all([
    q.query("SELECT * FROM workouts ORDER BY created_at, id"),
    q.query("SELECT workout_id, video_id, rest_sec FROM workout_steps ORDER BY workout_id, position"),
  ]);
  return rows.map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    title: r.title as string,
    description: r.description as string,
    level: r.level as Level,
    goals: r.goals as Goal[],
    published: r.published as boolean,
    createdAt: iso(r.created_at)!,
    steps: steps.filter((s) => s.workout_id === r.id).map((s) => ({ videoId: s.video_id as string, restSec: s.rest_sec as number })),
  }));
}

export async function listPayments(userId?: string): Promise<Payment[]> {
  const q = await db();
  const rows = userId
    ? await q.query("SELECT * FROM payments WHERE user_id = $1 ORDER BY created_at", [userId])
    : await q.query("SELECT * FROM payments ORDER BY created_at");
  return rows.map(toPayment);
}

const LOADERS = { users: listUsers, categories: listCategories, videos: listVideos, workouts: listWorkouts, payments: () => listPayments() };

/** Loads only the collections a page needs, in parallel: `const { videos, categories } = await load("videos", "categories")`. */
export async function load<K extends keyof Data>(...keys: K[]): Promise<Pick<Data, K>> {
  const values = await Promise.all(keys.map((k) => LOADERS[k]()));
  return Object.fromEntries(keys.map((k, i) => [k, values[i]])) as Pick<Data, K>;
}

// ---------------------------------------------------------------------------------------------------------------------
// Users and members

async function insertUser(q: Pick<Sql, "query">, u: User) {
  return q.query(
    `INSERT INTO users (id, name, email, password_hash, role, created_at, trial_ends_at, sub_status, sub_period_end, sub_cancel_at_period_end, questionnaire)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (email) DO NOTHING RETURNING id`,
    [u.id, u.name, u.email, u.passwordHash, u.role, u.createdAt, u.trialEndsAt, u.subscription.status,
      u.subscription.currentPeriodEnd, u.subscription.cancelAtPeriodEnd, u.questionnaire ? JSON.stringify(u.questionnaire) : null],
  );
}

/** Returns false when the email is already registered. */
export async function createUser(user: User): Promise<boolean> {
  return (await insertUser(await db(), user)).length > 0;
}

export async function saveQuestionnaire(userId: string, questionnaire: Questionnaire) {
  await (await db()).query("UPDATE users SET questionnaire = $2 WHERE id = $1", [userId, JSON.stringify(questionnaire)]);
}

export async function toggleCompletedVideo(userId: string, videoId: string) {
  await (await db()).tx(async (q) => {
    const removed = await q.query("DELETE FROM completed_videos WHERE user_id = $1 AND video_id = $2 RETURNING video_id", [userId, videoId]);
    if (!removed.length) {
      await q.query("INSERT INTO completed_videos (user_id, video_id) SELECT $1, id FROM videos WHERE id = $2 ON CONFLICT DO NOTHING", [userId, videoId]);
    }
  });
}

/** Logs a finished guided workout and marks its exercises as done. */
export async function logWorkout(userId: string, workoutId: string) {
  await (await db()).tx(async (q) => {
    const [w] = await q.query("SELECT id FROM workouts WHERE id = $1", [workoutId]);
    if (!w) return;
    await q.query(
      "INSERT INTO completed_videos (user_id, video_id) SELECT $1, video_id FROM workout_steps WHERE workout_id = $2 ON CONFLICT DO NOTHING",
      [userId, workoutId],
    );
    await q.query("INSERT INTO workout_log (user_id, workout_id) VALUES ($1, $2)", [userId, workoutId]);
  });
}

/** Mock checkout: activates the subscription and records the payment together. */
export async function activateSubscription(userId: string, periodEnd: string, payment: Payment) {
  await (await db()).tx(async (q) => {
    await q.query("UPDATE users SET sub_status = 'ACTIVE', sub_period_end = $2, sub_cancel_at_period_end = false WHERE id = $1", [userId, periodEnd]);
    await q.query("INSERT INTO payments (id, user_id, amount_cents, created_at, card_last4, status) VALUES ($1,$2,$3,$4,$5,$6)",
      [payment.id, userId, Math.round(payment.amountEur * 100), payment.createdAt, payment.cardLast4, payment.status]);
  });
}

export async function cancelSubscription(userId: string) {
  await (await db()).query(
    "UPDATE users SET sub_status = 'CANCELED', sub_cancel_at_period_end = true WHERE id = $1 AND sub_status = 'ACTIVE'", [userId]);
}

export async function resumeSubscription(userId: string) {
  await (await db()).query(
    `UPDATE users SET sub_status = 'ACTIVE', sub_cancel_at_period_end = false
     WHERE id = $1 AND sub_status = 'CANCELED' AND sub_period_end > now()`, [userId]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Categories

/** Creates (no id) or updates a category. Returns an error message, or null when saved. */
export async function saveCategoryRecord(c: Omit<Category, "id" | "order"> & { id?: string }): Promise<string | null> {
  return (await db()).tx(async (q) => {
    const [clash] = await q.query("SELECT id FROM categories WHERE slug = $1 AND id <> $2", [c.slug, c.id ?? ""]);
    if (clash) return "Esiste già una categoria con questo nome.";
    if (c.id) {
      const updated = await q.query("UPDATE categories SET name = $2, description = $3, goals = $4, slug = $5 WHERE id = $1 RETURNING id",
        [c.id, c.name, c.description, c.goals, c.slug]);
      return updated.length ? null : "Categoria non trovata.";
    }
    await q.query(
      `INSERT INTO categories (id, slug, name, description, goals, sort_order)
       VALUES ($1,$2,$3,$4,$5,(SELECT coalesce(max(sort_order), 0) + 1 FROM categories))`,
      [newId(), c.slug, c.name, c.description, c.goals]);
    return null;
  });
}

/** Categories that still contain videos are kept. */
export async function deleteCategoryRecord(id: string) {
  await (await db()).query("DELETE FROM categories WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM videos WHERE category_id = $1)", [id]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Videos

export type VideoFields = Omit<Video, "id" | "createdAt" | "fileName" | "bunnyId" | "bunnyStatus">;

async function insertVideo(q: Pick<Sql, "query">, v: Video) {
  await q.query(
    `INSERT INTO videos (id, title, description, category_id, level, age_groups, goals, avoid_for, duration_min,
       file_name, bunny_id, bunny_status, external_url, published, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [v.id, v.title, v.description, v.categoryId, v.level, v.ageGroups, v.goals, v.avoidFor, v.durationMin,
      v.fileName, v.bunnyId, v.bunnyStatus, v.externalUrl, v.published, v.createdAt],
  );
}

export async function categoryExists(id: string) {
  return (await (await db()).query("SELECT 1 FROM categories WHERE id = $1", [id])).length > 0;
}

export async function createVideo(video: Video) {
  await insertVideo(await db(), video);
}

/** Updates the editable fields and, when given, the media source. Returns the video as it was before, or null. */
export async function updateVideo(
  id: string,
  fields: VideoFields,
  media?: Partial<Pick<Video, "fileName" | "bunnyId" | "bunnyStatus">>,
): Promise<Video | null> {
  return (await db()).tx(async (q) => {
    const [before] = await q.query("SELECT * FROM videos WHERE id = $1 FOR UPDATE", [id]);
    if (!before) return null;
    const prev = toVideo(before);
    const m = { fileName: prev.fileName, bunnyId: prev.bunnyId, bunnyStatus: prev.bunnyStatus, ...media };
    await q.query(
      `UPDATE videos SET title=$2, description=$3, category_id=$4, level=$5, age_groups=$6, goals=$7, avoid_for=$8,
         duration_min=$9, external_url=$10, published=$11, file_name=$12, bunny_id=$13, bunny_status=$14 WHERE id=$1`,
      [id, fields.title, fields.description, fields.categoryId, fields.level, fields.ageGroups, fields.goals, fields.avoidFor,
        fields.durationMin, fields.externalUrl, fields.published, m.fileName, m.bunnyId, m.bunnyStatus],
    );
    return prev;
  });
}

export async function setBunnyStatus(bunnyId: string, status: BunnyStatus) {
  await (await db()).query("UPDATE videos SET bunny_status = $2 WHERE bunny_id = $1", [bunnyId, status]);
}

/** Deletes the video (and, through the schema, its completions and workout steps). Returns the deleted video. */
export async function deleteVideoRecord(id: string): Promise<Video | null> {
  const [row] = await (await db()).query("DELETE FROM videos WHERE id = $1 RETURNING *", [id]);
  return row ? toVideo(row) : null;
}

export async function toggleVideoPublished(id: string) {
  await (await db()).query("UPDATE videos SET published = NOT published WHERE id = $1", [id]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Workouts

async function insertWorkout(q: Pick<Sql, "query">, w: Workout) {
  await q.query("INSERT INTO workouts (id, slug, title, description, level, goals, published, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
    [w.id, w.slug, w.title, w.description, w.level, w.goals, w.published, w.createdAt]);
  await insertSteps(q, w.id, w.steps);
}

async function insertSteps(q: Pick<Sql, "query">, workoutId: string, steps: WorkoutStep[]) {
  for (const [i, s] of steps.entries()) {
    await q.query("INSERT INTO workout_steps (workout_id, position, video_id, rest_sec) VALUES ($1,$2,$3,$4)", [workoutId, i, s.videoId, s.restSec]);
  }
}

/** Creates (no id) or updates a workout with its steps. Returns an error message, or null when saved. */
export async function saveWorkoutRecord(w: Omit<Workout, "id" | "createdAt"> & { id?: string }): Promise<string | null> {
  return (await db()).tx(async (q) => {
    const ids = [...new Set(w.steps.map((s) => s.videoId))];
    const [{ n }] = await q.query<{ n: number }>("SELECT count(*)::int AS n FROM videos WHERE id = ANY($1)", [ids]);
    if (n !== ids.length) return "Uno dei video selezionati non esiste più.";
    const [clash] = await q.query("SELECT id FROM workouts WHERE slug = $1 AND id <> $2", [w.slug, w.id ?? ""]);
    if (clash) return "Esiste già un allenamento con questo titolo.";
    if (w.id) {
      const updated = await q.query(
        "UPDATE workouts SET slug=$2, title=$3, description=$4, level=$5, goals=$6, published=$7 WHERE id=$1 RETURNING id",
        [w.id, w.slug, w.title, w.description, w.level, w.goals, w.published]);
      if (!updated.length) return "Allenamento non trovato.";
      await q.query("DELETE FROM workout_steps WHERE workout_id = $1", [w.id]);
      await insertSteps(q, w.id, w.steps);
    } else {
      await insertWorkout(q, { ...w, id: newId(), createdAt: new Date().toISOString() });
    }
    return null;
  });
}

export async function deleteWorkoutRecord(id: string) {
  await (await db()).query("DELETE FROM workouts WHERE id = $1", [id]);
}

export async function toggleWorkoutPublished(id: string) {
  await (await db()).query("UPDATE workouts SET published = NOT published WHERE id = $1", [id]);
}

// ---------------------------------------------------------------------------------------------------------------------

export function newId() {
  return crypto.randomUUID();
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
