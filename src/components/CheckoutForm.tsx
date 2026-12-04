"use client";

import { useActionState } from "react";
import { mockCheckout } from "@/app/actions/member";
import { FormMessage, SubmitButton } from "./Form";

export function CheckoutForm() {
  const [state, action] = useActionState(mockCheckout, undefined);
  return (
    <form action={action} className="space-y-5">
      <p className="text-xs uppercase tracking-[0.18em] font-bold text-sage">Pagamento simulato · nessun addebito reale</p>
      <FormMessage state={state} />
      <div>
        <label className="label" htmlFor="card">Numero carta</label>
        <input id="card" name="card" className="input font-mono" inputMode="numeric" placeholder="4242 4242 4242 4242" autoComplete="off" required />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="expiry">Scadenza</label>
          <input id="expiry" name="expiry" className="input font-mono" placeholder="MM/AA" autoComplete="off" required />
        </div>
        <div>
          <label className="label" htmlFor="cvc">CVC</label>
          <input id="cvc" name="cvc" className="input font-mono" inputMode="numeric" placeholder="123" autoComplete="off" required />
        </div>
      </div>
      <SubmitButton className="btn btn-clay w-full" pendingText="Elaborazione…">Attiva abbonamento</SubmitButton>
      <p className="text-xs text-muted">Usa 4242 4242 4242 4242 per un pagamento riuscito, 4000 0000 0000 0002 per simulare un rifiuto.</p>
    </form>
  );
}
