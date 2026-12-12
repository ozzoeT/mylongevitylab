import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Accedi" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reimpostata?: string; confermata?: string }> }) {
  const { reimpostata, confermata } = await searchParams;
  return (
    <section className="mx-auto max-w-md px-5 py-20">
      <p className="eyebrow">Bentornato</p>
      <h1 className="mt-4 text-4xl text-forest mb-10">Accedi alla tua area</h1>
      {reimpostata && <p role="status" className="mb-6 border-l-2 border-forest bg-sage-soft px-4 py-3 text-sm">Password aggiornata. Ora puoi accedere.</p>}
      {confermata && <p role="status" className="mb-6 border-l-2 border-forest bg-sage-soft px-4 py-3 text-sm">Email confermata. Ora puoi accedere.</p>}
      <AuthForm mode="login" />
    </section>
  );
}
