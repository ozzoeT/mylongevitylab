"use server";

import { redirect } from "next/navigation";
import { createUser, getUserByEmail, newId, type User } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, destroySession } from "@/lib/auth";
import { TRIAL_DAYS } from "@/lib/options";

export type FormState = { error?: string; ok?: string } | undefined;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await getUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) return { error: "Email o password non corretti." };
  await createSession(user.id);
  if (user.role === "ADMIN") redirect("/admin");
  redirect(user.questionnaire ? "/area" : "/area/questionario");
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (name.length < 2) return { error: "Inserisci il tuo nome." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Inserisci un'email valida." };
  if (password.length < 8) return { error: "La password deve avere almeno 8 caratteri." };

  const now = new Date();
  const user: User = {
    id: newId(),
    name,
    email,
    passwordHash: hashPassword(password),
    role: "MEMBER",
    createdAt: now.toISOString(),
    trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * 86_400_000).toISOString(),
    subscription: { status: "NONE", currentPeriodEnd: null, cancelAtPeriodEnd: false },
    questionnaire: null,
    completedVideoIds: [],
  };
  if (!(await createUser(user))) return { error: "Esiste già un account con questa email." };
  await createSession(user.id);
  redirect("/area/questionario");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
