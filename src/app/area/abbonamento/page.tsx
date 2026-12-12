import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { accessState } from "@/lib/access";
import { readData } from "@/lib/db";
import { MONTHLY_PRICE_EUR } from "@/lib/options";
import { cancelSubscription, resumeSubscription } from "@/app/actions/member";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata: Metadata = { title: "Abbonamento" };

const fmt = (d: Date | string) => new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ scaduto?: string; attivato?: string }> }) {
  const user = await requireUser();
  const { scaduto, attivato } = await searchParams;
  const access = accessState(user);
  const payments = (await readData()).payments.filter((p) => p.userId === user.id).reverse();

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <p className="eyebrow">Abbonamento</p>
      <h1 className="mt-4 text-4xl md:text-5xl text-forest">Il tuo piano</h1>

      {scaduto && access.phase === "expired" && (
        <p className="mt-8 border-l-2 border-clay bg-clay-soft/40 px-4 py-3">
          Il periodo di prova è terminato. Attiva l&apos;abbonamento per continuare ad accedere ai video.
        </p>
      )}
      {attivato && (
        <p className="mt-8 border-l-2 border-forest bg-sage-soft px-4 py-3">Abbonamento attivato. Buon allenamento!</p>
      )}

      <div className="mt-10 panel p-8 grid gap-6 md:grid-cols-[1fr_auto] items-center">
        <div>
          <p className="text-sm text-muted">Stato</p>
          <p className="mt-1 font-serif text-3xl text-forest">
            {access.phase === "admin" && "Account istruttore"}
            {access.phase === "trial" && `Prova gratuita · ${access.trialDaysLeft} giorni rimasti`}
            {access.phase === "active" && "Abbonamento attivo"}
            {access.phase === "canceled" && "Disdetto"}
            {access.phase === "expired" && "Accesso sospeso"}
          </p>
          <p className="mt-2 text-sm text-ink/75">
            {access.phase === "trial" && `La prova termina il ${fmt(user.trialEndsAt)}. Nessun addebito automatico.`}
            {access.phase === "active" && access.periodEnd && `Rinnovo il ${fmt(access.periodEnd)} · ${MONTHLY_PRICE_EUR} € / mese`}
            {access.phase === "canceled" && access.periodEnd && `Accesso garantito fino al ${fmt(access.periodEnd)}.`}
          </p>
        </div>
        {access.phase === "active" && (
          <form action={cancelSubscription}>
            <button className="btn btn-ghost text-clay-dark">Disdici</button>
          </form>
        )}
        {access.phase === "canceled" && (
          <form action={resumeSubscription}>
            <button className="btn btn-primary">Riattiva</button>
          </form>
        )}
      </div>

      {(access.phase === "trial" || access.phase === "expired") && (
        <section className="mt-12 grid gap-10 md:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="text-3xl text-forest">Attiva l&apos;abbonamento mensile</h2>
            <p className="mt-4 font-serif text-5xl">{MONTHLY_PRICE_EUR} €<span className="text-lg text-muted font-sans"> / mese</span></p>
            <p className="mt-4 text-sm text-ink/75">
              {access.phase === "trial"
                ? "Se attivi ora, il primo mese parte alla fine della prova: non perdi nessun giorno gratuito."
                : "Accesso immediato a tutta la libreria. Disdici quando vuoi."}
            </p>
          </div>
          <div className="panel p-8">
            <CheckoutForm />
          </div>
        </section>
      )}

      {payments.length > 0 && (
        <section className="mt-14">
          <h2 className="text-2xl text-forest border-t border-ink pt-5">Pagamenti</h2>
          <table className="mt-4 w-full text-sm">
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-sand">
                  <td className="py-3">{fmt(p.createdAt)}</td>
                  <td className="py-3 text-muted">Carta •••• {p.cardLast4}</td>
                  <td className="py-3 text-right font-semibold">{p.amountEur.toFixed(2)} €</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
