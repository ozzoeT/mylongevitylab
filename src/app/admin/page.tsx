import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { load } from "@/lib/db";
import { accessState } from "@/lib/access";
import { GOALS, labelOf } from "@/lib/options";

export default async function AdminHome() {
  await requireAdmin();
  const { users, videos, categories, payments } = await load("users", "videos", "categories", "payments");
  const members = users.filter((u) => u.role === "MEMBER");
  const phases = members.map((u) => accessState(u).phase);
  const count = (p: string) => phases.filter((x) => x === p).length;
  const revenue = payments.reduce((s, p) => s + p.amountEur, 0);

  const goalCounts = GOALS.map((g) => ({ ...g, n: members.filter((m) => m.questionnaire?.goal === g.value).length }));
  const maxGoal = Math.max(1, ...goalCounts.map((g) => g.n));

  const stats = [
    ["Iscritti", members.length],
    ["In prova", count("trial")],
    ["Abbonati", count("active") + count("canceled")],
    ["Scaduti", count("expired")],
    ["Video pubblicati", videos.filter((v) => v.published).length],
    ["Incassato (mock)", `${revenue} €`],
  ];

  return (
    <>
      <p className="eyebrow">Panoramica</p>
      <h1 className="mt-3 text-4xl text-forest">Buongiorno.</h1>

      <div className="mt-10 grid grid-cols-2 lg:grid-cols-3 border-t border-l border-sand">
        {stats.map(([label, value]) => (
          <div key={label} className="border-b border-r border-sand p-5 bg-paper">
            <p className="text-xs uppercase tracking-wider font-semibold text-muted">{label}</p>
            <p className="mt-2 font-serif text-4xl text-forest">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="text-2xl text-forest">Obiettivi degli iscritti</h2>
          <p className="text-sm text-muted mt-1">Utile per decidere quali video girare.</p>
          <ul className="mt-5 space-y-3">
            {goalCounts.map((g) => (
              <li key={g.value} className="text-sm">
                <div className="flex justify-between"><span>{g.label}</span><span className="font-semibold">{g.n}</span></div>
                <div className="mt-1 h-1.5 bg-sand"><div className="h-full bg-clay" style={{ width: `${(g.n / maxGoal) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl text-forest">Contenuti per categoria</h2>
          <ul className="mt-5 border-t border-ink">
            {categories.sort((a, b) => a.order - b.order).map((c) => (
              <li key={c.id} className="flex justify-between border-b border-sand py-3 text-sm">
                <span>{c.name}</span>
                <span className="text-muted">{videos.filter((v) => v.categoryId === c.id).length} video · {labelOf(GOALS, c.goals[0])}</span>
              </li>
            ))}
          </ul>
          <Link href="/admin/video/nuovo" className="btn btn-clay mt-6">Carica un nuovo video</Link>
        </section>
      </div>
    </>
  );
}
