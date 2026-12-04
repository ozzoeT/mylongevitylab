import Link from "next/link";
import type { Metadata } from "next";
import { MONTHLY_PRICE_EUR, TRIAL_DAYS } from "@/lib/options";

export const metadata: Metadata = { title: "Prezzi" };

const INCLUDED = [
  "Accesso completo alla libreria video, per tutte le categorie",
  "Percorso personalizzato dal questionario, aggiornabile in ogni momento",
  "Allenamenti guidati: i video partono in sequenza, con timer per i riposi",
  "Nuovi video ogni mese",
  "Esclusione automatica degli esercizi non adatti alle tue limitazioni",
  "Tracciamento degli esercizi completati",
];

const FAQ = [
  ["Mi serve attrezzatura?", "La maggior parte dei video richiede solo un tappetino. Per alcuni esercizi di forza servono un elastico e un manubrio o un kettlebell leggero."],
  ["Cosa succede alla fine della prova?", `Dopo ${TRIAL_DAYS} giorni puoi attivare l'abbonamento mensile. Se non lo fai, l'accesso ai video si sospende: nessun addebito automatico.`],
  ["Posso disdire?", "Sì, in qualsiasi momento dalla tua area. Mantieni l'accesso fino alla fine del mese già pagato."],
  ["Non mi alleno da anni, fa per me?", "Assolutamente. Il questionario parte dal tuo livello attuale: ti proporremo sessioni brevi e progressioni graduali, senza fretta."],
];

export default function PricingPage() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
      <p className="eyebrow">Prezzi</p>
      <h1 className="mt-5 text-5xl md:text-6xl text-forest max-w-3xl">Un solo piano. Tutto incluso.</h1>

      <div className="mt-14 grid gap-10 md:grid-cols-[1fr_1.2fr]">
        <div className="bg-forest text-cream p-10">
          <p className="eyebrow !text-clay-soft">Abbonamento mensile</p>
          <p className="mt-6 font-serif text-7xl">
            {MONTHLY_PRICE_EUR}<span className="text-3xl"> €</span>
            <span className="text-lg text-cream/60 font-sans"> / mese</span>
          </p>
          <p className="mt-4 text-cream/80">dopo {TRIAL_DAYS} giorni di prova gratuita</p>
          <Link href="/registrati" className="btn btn-clay mt-10 w-full">
            Inizia la prova gratuita
          </Link>
          <p className="mt-3 text-xs text-cream/60 text-center">Nessuna carta richiesta per iniziare</p>
        </div>
        <ul className="border-t border-ink">
          {INCLUDED.map((item) => (
            <li key={item} className="flex gap-4 border-b border-sand py-5">
              <span className="text-clay font-serif text-xl leading-none">—</span>
              <span className="text-lg">{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-24 grid gap-10 md:grid-cols-[1fr_2fr]">
        <h2 className="text-4xl text-forest">Domande frequenti</h2>
        <div className="border-t border-ink">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-b border-sand py-5">
              <summary className="cursor-pointer list-none flex justify-between gap-6 text-lg font-semibold">
                {q}
                <span className="text-clay transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-ink/75 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
