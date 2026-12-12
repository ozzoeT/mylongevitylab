"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "./Form";
import { TRIAL_DAYS } from "@/lib/options";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [state, action] = useActionState(mode === "login" ? login : register, undefined);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      {mode === "register" && (
        <div>
          <label className="label" htmlFor="name">Nome</label>
          <input id="name" name="name" className="input" autoComplete="name" required />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={mode === "register" ? 8 : undefined}
          required
        />
        {mode === "register" && <p className="mt-1 text-xs text-muted">Almeno 8 caratteri.</p>}
        {mode === "login" && (
          <p className="mt-2 text-xs"><Link className="link text-muted" href="/password-dimenticata">Password dimenticata?</Link></p>
        )}
      </div>
      <SubmitButton className="btn btn-primary w-full">
        {mode === "login" ? "Accedi" : `Inizia i ${TRIAL_DAYS} giorni gratuiti`}
      </SubmitButton>
      <p className="text-sm text-center text-muted">
        {mode === "login" ? (
          <>Non hai un account? <Link className="link text-ink" href="/registrati">Registrati</Link></>
        ) : (
          <>Hai già un account? <Link className="link text-ink" href="/accedi">Accedi</Link></>
        )}
      </p>
    </form>
  );
}
