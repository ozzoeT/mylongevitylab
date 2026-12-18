import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { readData } from "@/lib/db";
import { labelOf, LEVELS } from "@/lib/options";
import { formatDuration } from "@/lib/workouts";
import { togglePublished } from "@/app/actions/admin";
import { DeleteVideoButton } from "@/components/DeleteVideoButton";

export default async function AdminVideos() {
  await requireAdmin();
  const { videos, categories } = (await readData());
  const cat = new Map(categories.map((c) => [c.id, c]));
  const sorted = [...videos].sort(
    (a, b) => (cat.get(a.categoryId)?.order ?? 0) - (cat.get(b.categoryId)?.order ?? 0) || a.title.localeCompare(b.title),
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Contenuti</p>
          <h1 className="mt-3 text-4xl text-forest">Video</h1>
        </div>
        <Link href="/admin/video/nuovo" className="btn btn-clay">+ Nuovo video</Link>
      </div>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink text-left text-xs uppercase tracking-wider text-muted">
              <th className="py-3 pr-4">Titolo</th>
              <th className="py-3 pr-4">Categoria</th>
              <th className="py-3 pr-4">Livello</th>
              <th className="py-3 pr-4">Sorgente</th>
              <th className="py-3 pr-4">Stato</th>
              <th className="py-3"></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((v) => (
              <tr key={v.id} className="border-b border-sand">
                <td className="py-3 pr-4">
                  <Link href={`/admin/video/${v.id}`} className="font-semibold hover:text-clay">{v.title}</Link>
                  <span className="block text-xs text-muted">{formatDuration(v.durationSec)}</span>
                </td>
                <td className="py-3 pr-4">{cat.get(v.categoryId)?.name}</td>
                <td className="py-3 pr-4">{labelOf(LEVELS, v.level)}</td>
                <td className="py-3 pr-4 text-muted">{v.fileName || v.bunnyId ? "File caricato" : v.externalUrl ? "Link esterno" : "— da caricare"}</td>
                <td className="py-3 pr-4">
                  <form action={togglePublished.bind(null, v.id)}>
                    <button className={`tag cursor-pointer ${v.published ? "!text-forest !border-sage" : ""}`}>
                      {v.published ? "Pubblicato" : "Bozza"}
                    </button>
                  </form>
                </td>
                <td className="py-3 text-right">
                  <DeleteVideoButton id={v.id} title={v.title} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
