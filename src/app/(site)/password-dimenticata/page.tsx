import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/PasswordForms";

export const metadata: Metadata = { title: "Password dimenticata" };

export default function ForgotPasswordPage() {
  return (
    <section className="mx-auto max-w-md px-5 py-20">
      <p className="eyebrow">Recupero accesso</p>
      <h1 className="mt-4 text-4xl text-forest mb-4">Hai dimenticato la password?</h1>
      <p className="mb-10 text-muted">Inserisci l&apos;email del tuo account: ti inviamo un link per sceglierne una nuova.</p>
      <ForgotPasswordForm />
    </section>
  );
}
