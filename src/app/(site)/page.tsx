import Link from "next/link";
import { load } from "@/lib/db";
import { GrowthRings } from "@/components/Graphics";
import { MONTHLY_PRICE_EUR, TRIAL_DAYS } from "@/lib/options";

export default async function HomePage() {
  const { categories, videos } = await load("categories", "videos");
  const counts = new Map<string, number>();
  for (const v of videos) if (v.published) counts.set(v.categoryId, (counts.get(v.categoryId) ?? 0) + 1);

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-20 md:pt-24 grid gap-12 md:grid-cols-[1.25fr_1fr] items-end">
        <div>
          <p className="eyebrow">Preparazione atletica · Salute · Longevità</p>
          <h1 className="mt-6 text-5xl md:text-7xl text-forest">
            Allenarsi bene,
            <br />
            <em className="italic text-clay">per molto tempo.</em>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-ink/80">
            Video di mobilità, forza, resistenza e prevenzione, spiegati con cura e organizzati per categoria. Rispondi a cinque domande e
            ricevi il percorso giusto per la tua età, la tua preparazione e il tuo obiettivo.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/registrati" className="btn btn-clay">
              Inizia {TRIAL_DAYS} giorni gratis
            </Link>
            <Link href="/chi-sono" className="btn btn-ghost text-forest">
              Conosci l&apos;istruttore
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted">Nessun addebito durante la prova. Poi {MONTHLY_PRICE_EUR} € al mese, disdici quando vuoi.</p>
        </div>
        <div className="relative aspect-[4/5] bg-clay text-paper overflow-hidden">
          <GrowthRings className="absolute inset-0 h-full w-full opacity-40" />
          <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-clay-dark/70 to-transparent">
            <p className="font-serif text-2xl leading-snug">
              &ldquo;Il corpo che curi a quarant&apos;anni è quello con cui vivrai a settanta.&rdquo;
            </p>
          </div>
        </div>
      </section>

      {/* Metodo */}
      <section id="metodo" className="bg-paper border-y border-sand">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <div className="grid gap-6 md:grid-cols-[1fr_2fr] items-start">
            <div>
              <p className="eyebrow">Il metodo</p>
              <h2 className="mt-4 text-4xl text-forest">Tre passi, nessuna scorciatoia.</h2>
            </div>
            <ol className="grid gap-10 sm:grid-cols-3">
              {[
                ["Il questionario", "Età, livello di preparazione, obiettivo, eventuali fastidi. Due minuti, si aggiorna quando vuoi."],
                ["Il tuo percorso", "Ricevi la categoria più adatta e una sequenza di video calibrata su di te, escludendo ciò che non fa per il tuo corpo."],
                ["La costanza", "Allenamenti guidati da 30–60 minuti: premi play, il timer scandisce i riposi e ti porta all'esercizio successivo."],
              ].map(([title, text], i) => (
                <li key={title} className="rule pt-5">
                  <span className="font-serif text-clay text-3xl">0{i + 1}</span>
                  <h3 className="mt-3 text-xl">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/75">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Categorie */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">La libreria</p>
            <h2 className="mt-4 text-4xl text-forest">Cinque aree di lavoro</h2>
          </div>
          <p className="max-w-md text-ink/75">Ogni categoria raccoglie esercizi spiegati ed eseguiti passo per passo, dal livello base all&apos;avanzato.</p>
        </div>
        <ul className="mt-12 border-t border-ink">
          {categories
            .sort((a, b) => a.order - b.order)
            .map((c, i) => (
              <li key={c.id} className="grid gap-2 md:grid-cols-[4rem_1fr_2fr_auto] items-baseline border-b border-sand py-6">
                <span className="font-serif text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-2xl text-forest">{c.name}</h3>
                <p className="text-ink/75">{c.description}</p>
                <span className="text-sm font-semibold text-clay">{counts.get(c.id) ?? 0} video</span>
              </li>
            ))}
        </ul>
      </section>

      {/* CTA */}
      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-6xl px-5 py-20 grid gap-8 md:grid-cols-[2fr_1fr] items-center">
          <h2 className="text-4xl md:text-5xl">
            Venti giorni per capire se fa per te.
            <span className="block italic text-clay-soft">Il resto lo dirà il tuo corpo.</span>
          </h2>
          <div className="md:text-right">
            <Link href="/registrati" className="btn btn-clay">
              Crea il tuo account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
