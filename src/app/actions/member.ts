"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as db from "@/lib/db";
import { newId } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { FITNESS_LEVELS, FREQUENCIES, GOALS, LIMITATIONS, MONTHLY_PRICE_EUR } from "@/lib/options";
import type { Questionnaire } from "@/lib/db";
import type { FormState } from "./auth";

const has = (list: readonly { value: string }[], v: string) => list.some((o) => o.value === v);

export async function saveQuestionnaire(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const age = Number(form.get("age"));
  const fitness = String(form.get("fitness") ?? "");
  const goal = String(form.get("goal") ?? "");
  const frequency = String(form.get("frequency") ?? "");
  const limitations = form.getAll("limitations").map(String).filter((l) => has(LIMITATIONS, l));
  const doesCardio = form.get("doesCardio") === "si";

  if (!Number.isInteger(age) || age < 14 || age > 99) return { error: "Indica un'età tra 14 e 99 anni." };
  if (!has(FITNESS_LEVELS, fitness)) return { error: "Seleziona il tuo livello di preparazione." };
  if (!has(GOALS, goal)) return { error: "Seleziona un obiettivo." };
  if (!has(FREQUENCIES, frequency)) return { error: "Indica quanti giorni puoi allenarti." };

  await db.saveQuestionnaire(user.id, {
    age,
    fitness,
    goal,
    frequency,
    limitations,
    doesCardio,
    updatedAt: new Date().toISOString(),
  } as Questionnaire);
  redirect("/area?nuovo=1");
}

export async function toggleCompleted(videoId: string) {
  const user = await requireUser();
  await db.toggleCompletedVideo(user.id, videoId);
  revalidatePath("/area", "layout");
}

/** Called by the guided player at the end of a workout: logs it and marks its exercises as done. */
export async function completeWorkout(workoutId: string) {
  const user = await requireUser();
  await db.logWorkout(user.id, workoutId);
  revalidatePath("/area", "layout");
}

/** Mock checkout: validates the shape of the card data, never stores it. */
export async function mockCheckout(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const card = String(form.get("card") ?? "").replace(/\s/g, "");
  const expiry = String(form.get("expiry") ?? "");
  const cvc = String(form.get("cvc") ?? "");
  if (!/^\d{16}$/.test(card)) return { error: "Il numero di carta deve avere 16 cifre (pagamento simulato)." };
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return { error: "Scadenza nel formato MM/AA." };
  if (!/^\d{3,4}$/.test(cvc)) return { error: "CVC non valido." };
  if (card.startsWith("4000")) return { error: "Pagamento rifiutato dalla banca (carta di test 4000…)." };

  const trialEnd = new Date(user.trialEndsAt);
  const start = trialEnd > new Date() ? trialEnd : new Date();
  await db.activateSubscription(user.id, new Date(start.getTime() + 30 * 86_400_000).toISOString(), {
    id: newId(),
    userId: user.id,
    amountEur: MONTHLY_PRICE_EUR,
    createdAt: new Date().toISOString(),
    cardLast4: card.slice(-4),
    status: "PAID",
  });
  redirect("/area/abbonamento?attivato=1");
}

export async function cancelSubscription() {
  const user = await requireUser();
  await db.cancelSubscription(user.id);
  revalidatePath("/area/abbonamento");
}

export async function resumeSubscription() {
  const user = await requireUser();
  await db.resumeSubscription(user.id);
  revalidatePath("/area/abbonamento");
}
