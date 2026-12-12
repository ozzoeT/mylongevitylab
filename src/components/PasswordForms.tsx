"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmEmail, requestPasswordReset, resendVerification, resetPassword } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "./Form";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, undefined);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <SubmitButton className="btn btn-primary w-full">Invia il link</SubmitButton>
      <p className="text-sm text-center text-muted">
        <Link className="link text-ink" href="/accedi">Torna all&apos;accesso</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPassword, undefined);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <div>
        <label className="label" htmlFor="password">Nuova password</label>
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" minLength={8} required />
        <p className="mt-1 text-xs text-muted">Almeno 8 caratteri.</p>
      </div>
      <div>
        <label className="label" htmlFor="confirm">Ripeti la password</label>
        <input id="confirm" name="confirm" type="password" className="input" autoComplete="new-password" minLength={8} required />
      </div>
      <SubmitButton className="btn btn-primary w-full">Salva la nuova password</SubmitButton>
    </form>
  );
}

export function ResendVerificationForm() {
  const [state, action] = useActionState(async () => resendVerification(), undefined);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary">Invia di nuovo la email</SubmitButton>
    </form>
  );
}

export function ConfirmEmailForm({ token }: { token: string }) {
  const [state, action] = useActionState(confirmEmail, undefined);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <SubmitButton className="btn btn-primary w-full">Conferma il mio indirizzo</SubmitButton>
    </form>
  );
}
