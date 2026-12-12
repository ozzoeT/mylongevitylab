import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmEmailForm } from "@/components/PasswordForms";

export const metadata: Metadata = { title: "Conferma email", robots: { index: false } };

export default async function ConfirmEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <section className="mx-auto max-w-md px-5 py-20">
      <p className="eyebrow">Benvenuto</p>
      <h1 className="mt-4 text-4xl text-forest mb-10">Conferma il tuo indirizzo email</h1>
      {token ? (
        <ConfirmEmailForm token={token} />
      ) : (
        <p className="text-muted">
          Link non valido. <Link className="link text-ink" href="/accedi">Accedi</Link> per riceverne uno nuovo.
        </p>
      )}
    </section>
  );
}
