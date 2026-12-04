"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ children, className = "btn btn-primary", pendingText = "Attendere…" }: {
  children: React.ReactNode;
  className?: string;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state?: { error?: string; ok?: string } }) {
  if (state?.error) return <p role="alert" className="border-l-2 border-clay bg-clay-soft/40 px-4 py-3 text-sm">{state.error}</p>;
  if (state?.ok) return <p role="status" className="border-l-2 border-forest bg-sage-soft px-4 py-3 text-sm">{state.ok}</p>;
  return null;
}
