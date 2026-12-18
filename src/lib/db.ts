import "server-only";
import path from "node:path";
import { Pool } from "pg";
import type { AgeGroup, FitnessLevel, Goal, Level, Limitation } from "./options";
import { buildSeed, seedWorkouts } from "./seed";

// Datastore on Neon Postgres: the rest of the app only talks to the functions exported here.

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
  /** Guided workouts finished by the member (optional for data saved before workouts existed). */
  workoutLog?: { workoutId: string; completedAt: string }[];
  /** false = signed up but email not confirmed yet. Absent on accounts created before verification existed (treated as confirmed). */
  emailVerified?: boolean;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  goals: Goal[];
  order: number;
}

export interface Video {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  level: Level;
  ageGroups: AgeGroup[];
  goals: Goal[];
  avoidFor: Limitation[];
  /** Length of the exercise in seconds. */
  durationSec: number;
  fileName: string | null;
  /** Bunny Stream video id, when the file is hosted on Bunny. */
  bunnyId?: string | null;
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

export interface PasswordReset {
  /** SHA-256 of the token sent by email (the raw token is never stored). */
  tokenHash: string;
  userId: string;
  expiresAt: string;
}

export interface Data {
  users: User[];
  categories: Category[];
  videos: Video[];
  workouts: Workout[];
  payments: Payment[];
  /** Optional: absent on datastores created before password recovery existed. */
  passwordResets?: PasswordReset[];
  /** Pending email-confirmation tokens (same shape as password resets). */
  emailVerifications?: PasswordReset[];
}

export const VIDEO_DIR = path.join(process.cwd(), "storage", "videos");

// Whole datastore lives in one JSONB row on Neon Postgres (table app_state).
// Reads are plain SELECTs; mutate() runs in a transaction holding a row lock, so concurrent writes serialize.
const globalForPg = globalThis as unknown as { __pgPool?: Pool; __pgReady?: Promise<void> };

function pool(): Pool {
  if (!globalForPg.__pgPool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    globalForPg.__pgPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  }
  return globalForPg.__pgPool;
}

function ready(): Promise<void> {
  if (!globalForPg.__pgReady) {
    globalForPg.__pgReady = (async () => {
      const p = pool();
      await p.query("CREATE TABLE IF NOT EXISTS app_state (id int PRIMARY KEY, data jsonb NOT NULL)");
      await p.query("INSERT INTO app_state (id, data) VALUES (1, $1) ON CONFLICT (id) DO NOTHING", [JSON.stringify(buildSeed())]);
    })().catch((e) => {
      globalForPg.__pgReady = undefined;
      throw e;
    });
  }
  return globalForPg.__pgReady;
}

function migrate(data: Data): boolean {
  let changed = false;
  // Durations used to be whole minutes (durationMin): convert to seconds.
  for (const v of data.videos as (Video & { durationMin?: number })[]) {
    if (v.durationSec === undefined) {
      v.durationSec = Math.round((v.durationMin ?? 1) * 60);
      delete v.durationMin;
      changed = true;
    }
  }
  if (data.workouts) return changed;
  // Datastores created before guided workouts existed: add the demo workouts that still match their videos.
  const ids = new Set(data.videos.map((v) => v.id));
  data.workouts = seedWorkouts(new Date().toISOString())
    .map((w) => ({ ...w, steps: w.steps.filter((s) => ids.has(s.videoId)) }))
    .filter((w) => w.steps.length >= 2);
  return true;
}

export async function readData(): Promise<Data> {
  await ready();
  const { rows } = await pool().query("SELECT data FROM app_state WHERE id = 1");
  const data = rows[0].data as Data;
  migrate(data);
  return data;
}

export async function mutate<T>(fn: (data: Data) => T): Promise<T> {
  await ready();
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query("SELECT data FROM app_state WHERE id = 1 FOR UPDATE");
    const data = rows[0].data as Data;
    migrate(data);
    const result = fn(data);
    await client.query("UPDATE app_state SET data = $1 WHERE id = 1", [JSON.stringify(data)]);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export function newId() {
  return crypto.randomUUID();
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
