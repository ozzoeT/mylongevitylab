import Link from "next/link";

export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  // Growth rings inside a circle: longevity, but understated.
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16.8" cy="17.6" r="9" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="17.4" cy="19" r="3.6" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className={`flex items-center gap-2.5 ${light ? "text-cream" : "text-forest"}`}>
      <LogoMark />
      <span className="font-serif text-xl leading-none tracking-tight">
        Longevity <em className="italic text-clay">Lab</em>
      </span>
    </Link>
  );
}
