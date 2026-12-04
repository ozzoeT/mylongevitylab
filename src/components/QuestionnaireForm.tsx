"use client";

import { useActionState, useState } from "react";
import { saveQuestionnaire } from "@/app/actions/member";
import { FITNESS_LEVELS, FREQUENCIES, GOALS, LIMITATIONS } from "@/lib/options";
import type { Questionnaire } from "@/lib/db";
import { FormMessage, SubmitButton } from "./Form";

const STEPS = ["Età", "Preparazione", "Obiettivo", "Tempo", "Attenzioni"];

export function QuestionnaireForm({ initial }: { initial: Questionnaire | null }) {
  const [state, action] = useActionState(saveQuestionnaire, undefined);
  const [step, setStep] = useState(0);
  const last = STEPS.length - 1;

  // All steps stay mounted (hidden) so every answer is submitted with the form.
  const section = (i: number) => (step === i ? "block" : "hidden");

  function next(e: React.MouseEvent<HTMLButtonElement>) {
    const fieldset = e.currentTarget.form?.querySelector<HTMLFieldSetElement>(`fieldset[data-step="${step}"]`);
    const invalid = fieldset?.querySelector<HTMLInputElement>("input:invalid");
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    setStep((s) => Math.min(last, s + 1));
  }

  return (
    <form action={action} className="space-y-8">
      <ol className="flex gap-2" aria-label="Avanzamento">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <div className={`h-1 ${i <= step ? "bg-clay" : "bg-sand"}`} />
            <span className={`mt-2 block text-xs font-semibold ${i === step ? "text-ink" : "text-muted"}`}>{s}</span>
          </li>
        ))}
      </ol>

      <FormMessage state={state} />

      <fieldset data-step="0" className={section(0)}>
        <legend className="font-serif text-2xl mb-5">Quanti anni hai?</legend>
        <input name="age" type="number" min={14} max={99} required defaultValue={initial?.age} className="input max-w-40 text-2xl font-serif" />
      </fieldset>

      <fieldset data-step="1" className={section(1)}>
        <legend className="font-serif text-2xl mb-5">Come descriveresti la tua preparazione attuale?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {FITNESS_LEVELS.map((o) => (
            <label key={o.value} className="choice">
              <input type="radio" name="fitness" value={o.value} required defaultChecked={initial?.fitness === o.value} />
              <span>
                <span className="font-semibold block">{o.label}</span>
                <span className="text-sm text-muted">{o.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset data-step="2" className={section(2)}>
        <legend className="font-serif text-2xl mb-5">Qual è il tuo obiettivo principale?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {GOALS.map((o) => (
            <label key={o.value} className="choice">
              <input type="radio" name="goal" value={o.value} required defaultChecked={initial?.goal === o.value} />
              <span>
                <span className="font-semibold block">{o.label}</span>
                <span className="text-sm text-muted">{o.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset data-step="3" className={section(3)}>
        <legend className="font-serif text-2xl mb-5">Quanto tempo puoi dedicare?</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {FREQUENCIES.map((o) => (
            <label key={o.value} className="choice">
              <input type="radio" name="frequency" value={o.value} required defaultChecked={initial?.frequency === o.value} />
              <span className="font-semibold">{o.label}</span>
            </label>
          ))}
        </div>
        <p className="font-serif text-2xl mt-10 mb-2">Fai già attività aerobica regolare?</p>
        <p className="text-sm text-muted mb-5">Camminata veloce, corsa, bici, nuoto: almeno due volte a settimana.</p>
        <div className="grid gap-3 grid-cols-2 max-w-sm">
          {[["si", "Sì"], ["no", "No"]].map(([v, l]) => (
            <label key={v} className="choice">
              <input type="radio" name="doesCardio" value={v} required defaultChecked={initial ? (initial.doesCardio ? v === "si" : v === "no") : false} />
              <span className="font-semibold">{l}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset data-step="4" className={section(4)}>
        <legend className="font-serif text-2xl mb-2">Ci sono zone a cui fare attenzione?</legend>
        <p className="text-sm text-muted mb-5">Escluderemo gli esercizi sconsigliati. Lascia vuoto se non hai fastidi.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {LIMITATIONS.map((o) => (
            <label key={o.value} className="choice">
              <input type="checkbox" name="limitations" value={o.value} defaultChecked={initial?.limitations.includes(o.value)} />
              <span className="font-semibold">{o.label}</span>
            </label>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted">In caso di dolore acuto o patologie consulta un medico prima di allenarti.</p>
      </fieldset>

      <div className="flex justify-between gap-4 border-t border-sand pt-6">
        <button type="button" className="btn btn-ghost text-forest" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
          Indietro
        </button>
        {step < last ? (
          <button type="button" className="btn btn-primary" onClick={next}>
            Avanti
          </button>
        ) : (
          <SubmitButton className="btn btn-clay" pendingText="Preparo il percorso…">
            Crea il mio percorso
          </SubmitButton>
        )}
      </div>
    </form>
  );
}
