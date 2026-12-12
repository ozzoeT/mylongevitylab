import { requireAdmin } from "@/lib/auth";
import { readData } from "@/lib/db";
import { accessState } from "@/lib/access";
import { FITNESS_LEVELS, GOALS, labelOf } from "@/lib/options";

const PHASE_LABEL = { trial: "In prova", active: "Abbonato", canceled: "Disdetto", expired: "Scaduto", admin: "Admin" };

export default async function AdminMembers() {
  await requireAdmin();
  const members = (await readData()).users.filter((u) => u.role === "MEMBER");
  const fmt = (d: string) => new Date(d).toLocaleDateString("it-IT");

  return (
    <>
      <p className="eyebrow">Community</p>
      <h1 className="mt-3 text-4xl text-forest">Iscritti</h1>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink text-left text-xs uppercase tracking-wider text-muted">
              <th className="py-3 pr-4">Nome</th>
              <th className="py-3 pr-4">Profilo</th>
              <th className="py-3 pr-4">Stato</th>
              <th className="py-3 pr-4">Iscritto il</th>
              <th className="py-3 pr-4 text-right">Video fatti</th>
            </tr>
          </thead>
          <tbody>
            {members.map((u) => {
              const a = accessState(u);
              const q = u.questionnaire;
              return (
                <tr key={u.id} className="border-b border-sand align-top">
                  <td className="py-3 pr-4"><span className="font-semibold">{u.name}</span><span className="block text-xs text-muted">{u.email}</span></td>
                  <td className="py-3 pr-4">
                    {q ? `${q.age} anni · ${labelOf(FITNESS_LEVELS, q.fitness)} · ${labelOf(GOALS, q.goal)}` : <span className="text-muted">Questionario non compilato</span>}
                  </td>
                  <td className="py-3 pr-4">
                    <span className={`tag ${a.phase === "expired" ? "!text-clay-dark !border-clay-soft" : a.phase === "active" ? "!text-forest !border-sage" : ""}`}>
                      {PHASE_LABEL[a.phase]}{a.phase === "trial" ? ` · ${a.trialDaysLeft} gg` : ""}
                    </span>
                  </td>
                  <td className="py-3 pr-4">{fmt(u.createdAt)}</td>
                  <td className="py-3 pr-4 text-right">{u.completedVideoIds.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {members.length === 0 && <p className="mt-6 text-muted">Ancora nessun iscritto.</p>}
      </div>
    </>
  );
}
