import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Accedi" };

export default function LoginPage() {
  return (
    <section className="mx-auto max-w-md px-5 py-20">
      <p className="eyebrow">Bentornato</p>
      <h1 className="mt-4 text-4xl text-forest mb-10">Accedi alla tua area</h1>
      <AuthForm mode="login" />
    </section>
  );
}
