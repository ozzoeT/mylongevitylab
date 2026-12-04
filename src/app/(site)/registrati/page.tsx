import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { MONTHLY_PRICE_EUR, TRIAL_DAYS } from "@/lib/options";

export const metadata: Metadata = { title: "Registrati" };

export default function RegisterPage() {
  return (
    <section className="mx-auto max-w-5xl px-5 py-20 grid gap-14 md:grid-cols-2">
      <div>
        <p className="eyebrow">Prova gratuita</p>
        <h1 className="mt-4 text-5xl text-forest">{TRIAL_DAYS} giorni per iniziare a muoverti meglio.</h1>
        <ul className="mt-10 space-y-4 text-ink/80">
          <li className="rule pt-4">Accesso completo a tutta la libreria</li>
          <li className="rule pt-4">Percorso personalizzato dopo un breve questionario</li>
          <li className="rule pt-4">Nessuna carta richiesta, poi {MONTHLY_PRICE_EUR} € al mese se vuoi continuare</li>
        </ul>
      </div>
      <div className="panel p-8">
        <AuthForm mode="register" />
      </div>
    </section>
  );
}
