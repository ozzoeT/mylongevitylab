import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, needsEmailVerification } from "@/lib/auth";
import { ResendVerificationForm } from "@/components/PasswordForms";
import { logout } from "@/app/actions/auth";

export const metadata: Metadata = { title: "Conferma la tua email", robots: { index: false } };

export default async function VerifyEmailPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/accedi");
  if (!needsEmailVerification(user)) redirect(user.role === "ADMIN" ? "/admin" : "/area");
  return (
    <section className="mx-auto max-w-md px-5 py-20">
      <p className="eyebrow">Ultimo passaggio</p>
      <h1 className="mt-4 text-4xl text-forest mb-4">Controlla la tua email</h1>
      <p className="text-muted mb-8">
        Abbiamo inviato un link di conferma a <strong className="text-ink">{user.email}</strong>. Aprilo per attivare l&apos;account
        e iniziare la prova gratuita. Se non lo trovi, guarda nella cartella spam.
      </p>
      <ResendVerificationForm />
      <form action={logout} className="mt-8">
        <button className="link text-sm text-muted cursor-pointer">Esci e usa un altro account</button>
      </form>
    </section>
  );
}
