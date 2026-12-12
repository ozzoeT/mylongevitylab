"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { mutate, newId } from "@/lib/db";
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

  await mutate((data) => {
    const u = data.users.find((x) => x.id === user.id)!;
    u.questionnaire = {
      age,
      fitness,
      goal,
      frequency,
      limitations,
      doesCardio,
      updatedAt: new Date().toISOString(),
    } as Questionnaire;
  });
  redirect("/area?nuovo=1");
}

export async function toggleCompleted(videoId: string) {
  const user = await requireUser();
  await mutate((data) => {
    const u = data.users.find((x) => x.id === user.id)!;
    u.completedVideoIds = u.completedVideoIds.includes(videoId)
      ? u.completedVideoIds.filter((id) => id !== videoId)
      : [...u.completedVideoIds, videoId];
  });
  revalidatePath("/area", "layout");
}

/** Called by the guided player at the end of a workout: logs it and marks its exercises as done. */
export async function completeWorkout(workoutId: string) {
  const user = await requireUser();
  await mutate((data) => {
    const workout = data.workouts.find((w) => w.id === workoutId);
    const u = data.users.find((x) => x.id === user.id);
    if (!workout || !u) return;
    const done = new Set(u.completedVideoIds);
    for (const s of workout.steps) done.add(s.videoId);
    u.completedVideoIds = [...done];
    u.workoutLog = [...(u.workoutLog ?? []), { workoutId, completedAt: new Date().toISOString() }];
  });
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

  await mutate((data) => {
    const u = data.users.find((x) => x.id === user.id)!;
    const trialEnd = new Date(u.trialEndsAt);
    const start = trialEnd > new Date() ? trialEnd : new Date();
    u.subscription = {
      status: "ACTIVE",
      currentPeriodEnd: new Date(start.getTime() + 30 * 86_400_000).toISOString(),
      cancelAtPeriodEnd: false,
    };
    data.payments.push({
      id: newId(),
      userId: u.id,
      amountEur: MONTHLY_PRICE_EUR,
      createdAt: new Date().toISOString(),
      cardLast4: card.slice(-4),
      status: "PAID",
    });
  });
  redirect("/area/abbonamento?attivato=1");
}

export async function cancelSubscription() {
  const user = await requireUser();
  await mutate((data) => {
    const u = data.users.find((x) => x.id === user.id)!;
    if (u.subscription.status === "ACTIVE") {
      u.subscription.status = "CANCELED";
      u.subscription.cancelAtPeriodEnd = true;
    }
  });
  revalidatePath("/area/abbonamento");
}

export async function resumeSubscription() {
  const user = await requireUser();
  await mutate((data) => {
    const u = data.users.find((x) => x.id === user.id)!;
    if (u.subscription.status === "CANCELED" && u.subscription.currentPeriodEnd && new Date(u.subscription.currentPeriodEnd) > new Date()) {
      u.subscription.status = "ACTIVE";
      u.subscription.cancelAtPeriodEnd = false;
    }
  });
  revalidatePath("/area/abbonamento");
}
