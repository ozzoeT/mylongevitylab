"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { readData, mutate, newId, type Data } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, destroySession, getCurrentUser } from "@/lib/auth";
import { TRIAL_DAYS } from "@/lib/options";
import { appUrl, passwordResetEmail, sendEmail, verifyEmailEmail } from "@/lib/email";

export type FormState = { error?: string; ok?: string } | undefined;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = (await readData()).users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) return { error: "Email o password non corretti." };
  await createSession(user.id);
  if (user.role === "ADMIN") redirect("/admin");
  redirect(user.questionnaire ? "/area" : "/area/questionario");
}

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const sha256 = (v: string) => crypto.createHash("sha256").update(v).digest("hex");

function addVerificationToken(data: Data, userId: string, token: string) {
  const now = Date.now();
  data.emailVerifications = (data.emailVerifications ?? []).filter(
    (t) => t.userId !== userId && new Date(t.expiresAt).getTime() > now,
  );
  data.emailVerifications.push({ tokenHash: sha256(token), userId, expiresAt: new Date(now + VERIFY_TTL_MS).toISOString() });
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (name.length < 2) return { error: "Inserisci il tuo nome." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Inserisci un'email valida." };
  if (password.length < 8) return { error: "La password deve avere almeno 8 caratteri." };

  const token = crypto.randomBytes(32).toString("base64url");
  const result = await mutate((data) => {
    if (data.users.some((u) => u.email === email)) return null;
    const now = new Date();
    const user = {
      id: newId(),
      name,
      email,
      passwordHash: hashPassword(password),
      role: "MEMBER" as const,
      createdAt: now.toISOString(),
      trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * 86_400_000).toISOString(),
      subscription: { status: "NONE" as const, currentPeriodEnd: null, cancelAtPeriodEnd: false },
      questionnaire: null,
      completedVideoIds: [],
      emailVerified: false,
    };
    data.users.push(user);
    addVerificationToken(data, user.id, token);
    return user;
  });
  if (!result) return { error: "Esiste già un account con questa email." };
  await sendEmail({ to: email, ...verifyEmailEmail(name, `${appUrl()}/conferma-email?token=${token}`) }).catch((e) =>
    console.error("verification email failed", e),
  );
  await createSession(result.id);
  redirect("/verifica-email");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

const RESET_TTL_MS = 60 * 60 * 1000;
/** Always answers the same way, so it can't be used to discover which emails are registered. */
export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Inserisci un'email valida." };

  const token = crypto.randomBytes(32).toString("base64url");
  const found = await mutate((data) => {
    const user = data.users.find((u) => u.email === email);
    if (!user) return null;
    const now = Date.now();
    const resets = (data.passwordResets ??= []).filter((r) => new Date(r.expiresAt).getTime() > now);
    // At most one request per minute per account.
    const recent = resets.find((r) => r.userId === user.id && new Date(r.expiresAt).getTime() - now > RESET_TTL_MS - 60_000);
    data.passwordResets = resets;
    if (recent) return null;
    data.passwordResets = resets.filter((r) => r.userId !== user.id);
    data.passwordResets.push({ tokenHash: sha256(token), userId: user.id, expiresAt: new Date(now + RESET_TTL_MS).toISOString() });
    return { name: user.name };
  });
  if (found) {
    const link = `${appUrl()}/reimposta-password?token=${token}`;
    await sendEmail({ to: email, ...passwordResetEmail(found.name, link) }).catch((e) => console.error("reset email failed", e));
  }
  return { ok: "Se l'email è registrata, ti abbiamo inviato un link per reimpostare la password. Controlla anche la cartella spam." };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 8) return { error: "La password deve avere almeno 8 caratteri." };
  if (password !== confirm) return { error: "Le due password non coincidono." };

  const hash = sha256(token);
  const ok = await mutate((data) => {
    const now = Date.now();
    const reset = (data.passwordResets ?? []).find((r) => r.tokenHash === hash && new Date(r.expiresAt).getTime() > now);
    const user = reset && data.users.find((u) => u.id === reset.userId);
    if (!reset || !user) return false;
    user.passwordHash = hashPassword(password);
    user.emailVerified = true; // having received the reset link proves the address is theirs
    data.passwordResets = (data.passwordResets ?? []).filter((r) => r.userId !== user.id);
    return true;
  });
  if (!ok) return { error: "Il link non è valido o è scaduto. Richiedine uno nuovo." };
  redirect("/accedi?reimpostata=1");
}

/** Sends the confirmation email again (max one per minute). */
export async function resendVerification(): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/accedi");
  if (user.emailVerified !== false) redirect("/area");
  const token = crypto.randomBytes(32).toString("base64url");
  const sent = await mutate((data) => {
    const now = Date.now();
    const recent = (data.emailVerifications ?? []).find(
      (t) => t.userId === user.id && new Date(t.expiresAt).getTime() - now > VERIFY_TTL_MS - 60_000,
    );
    if (recent) return false;
    addVerificationToken(data, user.id, token);
    return true;
  });
  if (!sent) return { error: "Hai appena richiesto una email: attendi un minuto prima di richiederla di nuovo." };
  await sendEmail({ to: user.email, ...verifyEmailEmail(user.name, `${appUrl()}/conferma-email?token=${token}`) }).catch((e) =>
    console.error("verification email failed", e),
  );
  return { ok: "Email inviata di nuovo. Controlla anche la cartella spam." };
}

export async function confirmEmail(_: FormState, form: FormData): Promise<FormState> {
  const hash = sha256(String(form.get("token") ?? ""));
  const ok = await mutate((data) => {
    const now = Date.now();
    const t = (data.emailVerifications ?? []).find((v) => v.tokenHash === hash && new Date(v.expiresAt).getTime() > now);
    const user = t && data.users.find((u) => u.id === t.userId);
    if (!t || !user) return false;
    user.emailVerified = true;
    data.emailVerifications = (data.emailVerifications ?? []).filter((v) => v.userId !== user.id);
    return true;
  });
  if (!ok) return { error: "Il link non è valido o è scaduto. Accedi e richiedine uno nuovo." };
  const current = await getCurrentUser();
  redirect(current ? "/area/questionario" : "/accedi?confermata=1");
}
