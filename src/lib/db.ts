import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { AgeGroup, FitnessLevel, Goal, Level, Limitation } from "./options";
import { buildSeed, seedWorkouts } from "./seed";

// Lightweight JSON datastore for the MVP. Swap with Prisma/Postgres for production:
// the rest of the app only talks to the functions exported here.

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
  durationMin: number;
  fileName: string | null;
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

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const VIDEO_DIR = path.join(process.cwd(), "storage", "videos");

export function readData(): Data {
  if (!fs.existsSync(DB_FILE)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const seed = buildSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2));
    return seed;
  }
  const data = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as Data;
  if (!data.workouts) {
    // Datastores created before guided workouts existed: add the demo workouts that still match their videos.
    const ids = new Set(data.videos.map((v) => v.id));
    data.workouts = seedWorkouts(new Date().toISOString())
      .map((w) => ({ ...w, steps: w.steps.filter((s) => ids.has(s.videoId)) }))
      .filter((w) => w.steps.length >= 2);
    writeData(data);
  }
  return data;
}

export function writeData(data: Data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

export function mutate<T>(fn: (data: Data) => T): T {
  const data = readData();
  const result = fn(data);
  writeData(data);
  return result;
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
