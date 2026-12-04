import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { logout } from "@/app/actions/auth";

const NAV = [
  { href: "/admin", label: "Panoramica" },
  { href: "/admin/video", label: "Video" },
  { href: "/admin/allenamenti", label: "Allenamenti" },
  { href: "/admin/categorie", label: "Categorie" },
  { href: "/admin/iscritti", label: "Iscritti" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className="flex-1 grid md:grid-cols-[15rem_1fr]">
      <aside className="bg-forest text-cream/85 md:min-h-screen">
        <div className="p-6"><Logo href="/admin" light /></div>
        <p className="px-6 eyebrow !text-clay-soft">Pannello istruttore</p>
        <nav className="mt-4 flex md:flex-col text-sm overflow-x-auto">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="px-6 py-2.5 hover:bg-forest-deep hover:text-cream whitespace-nowrap">
              {n.label}
            </Link>
          ))}
          <Link href="/area/libreria" className="px-6 py-2.5 hover:bg-forest-deep hover:text-cream whitespace-nowrap">
            Vedi come iscritto ↗
          </Link>
        </nav>
        <div className="hidden md:block p-6 mt-10 text-xs text-cream/60">
          <p>{user.name}</p>
          <form action={logout}><button className="mt-2 underline cursor-pointer">Esci</button></form>
        </div>
      </aside>
      <main className="p-6 md:p-10 max-w-5xl w-full">{children}</main>
    </div>
  );
}
