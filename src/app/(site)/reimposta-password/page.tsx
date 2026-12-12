import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/PasswordForms";

export const metadata: Metadata = { title: "Nuova password", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <section className="mx-auto max-w-md px-5 py-20">
      <p className="eyebrow">Recupero accesso</p>
      <h1 className="mt-4 text-4xl text-forest mb-10">Scegli una nuova password</h1>
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p className="text-muted">
          Link non valido. <Link className="link text-ink" href="/password-dimenticata">Richiedine uno nuovo</Link>.
        </p>
      )}
    </section>
  );
}
