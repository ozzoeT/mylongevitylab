import Link from "next/link";
import { Logo } from "./Logo";
import { getCurrentUser } from "@/lib/auth";

const NAV = [
  { href: "/#metodo", label: "Il metodo" },
  { href: "/chi-sono", label: "Chi sono" },
  { href: "/prezzi", label: "Prezzi" },
];

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-sand">
      <div className="mx-auto max-w-6xl px-5 h-18 flex items-center justify-between gap-6">
        <Logo />
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-clay transition-colors">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <Link href={user.role === "ADMIN" ? "/admin" : "/area"} className="btn btn-primary py-2.5">
              {user.role === "ADMIN" ? "Pannello istruttore" : "La mia area"}
            </Link>
          ) : (
            <>
              <Link href="/accedi" className="font-medium hover:text-clay hidden sm:inline">
                Accedi
              </Link>
              <Link href="/registrati" className="btn btn-clay py-2.5">
                Prova 20 giorni
              </Link>
            </>
          )}
        </div>
      </div>
      <nav className="md:hidden flex gap-6 px-5 pb-3 text-sm font-medium overflow-x-auto">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href}>
            {n.label}
          </Link>
        ))}
        {!user && <Link href="/accedi">Accedi</Link>}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-forest text-cream/80">
      <div className="mx-auto max-w-6xl px-5 py-14 grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            Allenamento consapevole per muoversi bene oggi e continuare a farlo tra vent&apos;anni. Salute fisica, a ogni età.
          </p>
        </div>
        <div className="text-sm space-y-2">
          <p className="eyebrow !text-clay-soft mb-3">Esplora</p>
          <Link href="/chi-sono" className="block hover:text-cream">Chi sono</Link>
          <Link href="/prezzi" className="block hover:text-cream">Prezzi</Link>
          <Link href="/registrati" className="block hover:text-cream">Inizia la prova</Link>
        </div>
        <div className="text-sm space-y-2">
          <p className="eyebrow !text-clay-soft mb-3">Contatti</p>
          <p>info@longevitylab.it</p>
          <p>Studio Longevity Lab — Milano</p>
        </div>
      </div>
      <div className="border-t border-cream/10">
        <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-cream/50">
          © {new Date().getFullYear()} Longevity Lab. I contenuti non sostituiscono il parere medico.
        </p>
      </div>
    </footer>
  );
}
