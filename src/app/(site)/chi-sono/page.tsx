import Link from "next/link";
import type { Metadata } from "next";
import { GrowthRings } from "@/components/Graphics";

export const metadata: Metadata = { title: "Chi sono" };

// NOTE: contenuti segnaposto — da sostituire con la biografia reale dell'istruttore.
const TIMELINE = [
  ["2008", "Laurea in Scienze Motorie, specializzazione in preparazione atletica."],
  ["2011", "Personal trainer: inizio del lavoro con adulti e sportivi amatoriali."],
  ["2016", "Programmi di ritorno all'attività dopo infortuni e lunghi periodi di stop."],
  ["2021", "Corsi di aggiornamento su mobilità, prevenzione e allenamento over 50."],
  ["Oggi", "Longevity Lab: il metodo per allenarsi a lungo, accessibile a tutti."],
];

export default function AboutPage() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-16 grid gap-12 md:grid-cols-[1fr_1.3fr] items-start">
        <div className="relative aspect-[3/4] bg-forest text-cream overflow-hidden">
          <GrowthRings className="absolute inset-0 h-full w-full opacity-25" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-serif text-[9rem] italic text-clay-soft/90 leading-none">LB</span>
          </div>
          <p className="absolute bottom-4 left-4 text-xs uppercase tracking-[0.2em] text-cream/70">Foto in arrivo</p>
        </div>
        <div>
          <p className="eyebrow">Chi sono</p>
          <h1 className="mt-5 text-5xl md:text-6xl text-forest">
            Emanuele Di Nicola.
            <span className="block italic text-clay">Preparatore atletico, allenare la longevità.</span>
          </h1>
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink/80">
            <p>
              Da oltre quindici anni passo le giornate in sala pesi e accanto alle persone che alleno. Ho seguito sportivi
              che inseguivano un risultato e adulti che volevano solo tornare a muoversi senza mal di schiena. Le esigenze cambiano, il
              principio no: <strong className="font-semibold text-forest">muoversi bene viene prima di muoversi tanto</strong>.
            </p>
            <p>
              Ho creato Longevity Lab per portare fuori dalla palestra il lavoro che faccio ogni giorno con chi alleno:
              esercizi semplici, spiegati con cura, scelti in base a chi sei davvero e non a chi vorresti essere domani.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-paper border-y border-sand">
        <div className="mx-auto max-w-6xl px-5 py-20 grid gap-12 md:grid-cols-3">
          {[
            ["Cosa faccio", "Programmi di mobilità, forza e resistenza per adulti, allenamento per la longevità, percorsi di prevenzione e ritorno all'attività."],
            ["Con chi lavoro", "Sportivi amatoriali, chi riparte da zero dopo anni di stop, over 50 che vogliono restare attivi e indipendenti."],
            ["Come lavoro", "Poche cose, fatte bene e con costanza. Progressioni graduali, tecnica prima del carico, ascolto dei segnali del corpo."],
          ].map(([t, d]) => (
            <div key={t} className="rule pt-5">
              <h2 className="text-2xl text-forest">{t}</h2>
              <p className="mt-3 leading-relaxed text-ink/75">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 grid gap-10 md:grid-cols-[1fr_2fr]">
        <div>
          <p className="eyebrow">Percorso</p>
          <h2 className="mt-4 text-4xl text-forest">Formazione ed esperienza</h2>
        </div>
        <ol className="border-t border-ink">
          {TIMELINE.map(([year, text]) => (
            <li key={year} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-sand py-5">
              <span className="font-serif text-xl text-clay">{year}</span>
              <span className="text-ink/80">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="panel p-10 md:p-14 grid gap-6 md:grid-cols-[2fr_1fr] items-center">
          <p className="font-serif text-3xl text-forest leading-snug">
            &ldquo;Non vendo trasformazioni in trenta giorni. Propongo un modo di allenarsi che puoi portarti dietro per i
            prossimi trent&apos;anni.&rdquo;
          </p>
          <div className="md:text-right">
            <Link href="/registrati" className="btn btn-clay">Allenati con me</Link>
          </div>
        </div>
      </section>
    </>
  );
}
