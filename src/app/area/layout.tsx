import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { accessState } from "@/lib/access";
import { Logo } from "@/components/Logo";
import { logout } from "@/app/actions/auth";

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const access = accessState(user);

  return (
    <>
      {access.phase === "trial" && (
        <div className="bg-clay text-paper text-sm">
          <div className="mx-auto max-w-6xl px-5 py-2 flex flex-wrap justify-between gap-2">
            <span>
              Prova gratuita: {access.trialDaysLeft === 1 ? "ultimo giorno" : `ancora ${access.trialDaysLeft} giorni`}
            </span>
            <Link href="/area/abbonamento" className="font-semibold underline underline-offset-4">Attiva l&apos;abbonamento</Link>
          </div>
        </div>
      )}
      <header className="border-b border-sand bg-paper/60">
        <div className="mx-auto max-w-6xl px-5 py-3 sm:py-0 sm:h-16 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-4 gap-y-2">
          <Logo href="/area" />
          <nav className="flex items-center gap-5 text-sm font-medium overflow-x-auto whitespace-nowrap w-full sm:w-auto">
            <Link href="/area" className="hover:text-clay">Il mio percorso</Link>
            <Link href="/area/libreria" className="hover:text-clay">Libreria</Link>
            <Link href="/area/allenamenti" className="hover:text-clay">Allenamenti</Link>
            <Link href="/area/abbonamento" className="hover:text-clay hidden sm:inline">Abbonamento</Link>
            {user.role === "ADMIN" && <Link href="/admin" className="hover:text-clay">Admin</Link>}
            <form action={logout}>
              <button className="text-muted hover:text-clay cursor-pointer">Esci</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-sand py-6 text-center text-xs text-muted">
        Longevity Lab · Esegui gli esercizi con attenzione e consulta un medico in caso di dolore.
      </footer>
    </>
  );
}
