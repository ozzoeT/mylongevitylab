import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readData, type User } from "./db";
import { accessState } from "./access";

const COOKIE = "ll_session";
const MAX_AGE = 60 * 60 * 24 * 30;
const SECRET = process.env.SESSION_SECRET ?? "dev-only-secret-change-me";

function sign(value: string) {
  return crypto.createHmac("sha256", SECRET).update(value).digest("base64url");
}

export async function createSession(userId: string) {
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  const store = await cookies();
  store.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (Date.now() > exp) return null;
    return (await readData()).users.find((u) => u.id === uid) ?? null;
  } catch {
    return null;
  }
}

/** Members who signed up but haven't confirmed their email yet. */
export function needsEmailVerification(user: User) {
  return user.role !== "ADMIN" && user.emailVerified === false;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/accedi");
  if (needsEmailVerification(user)) redirect("/verifica-email");
  return user;
}

/** Member pages that need an active trial or subscription. */
export async function requireAccess(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "ADMIN" && !accessState(user).hasAccess) redirect("/area/abbonamento?scaduto=1");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/area");
  return user;
}
