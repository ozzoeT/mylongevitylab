import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { load } from "@/lib/db";
import { labelOf, LEVELS } from "@/lib/options";
import { togglePublished } from "@/app/actions/admin";
import { refreshBunnyStatus } from "@/lib/bunny";
import type { Video } from "@/lib/db";

function sourceLabel(v: Video) {
  if (v.bunnyId) {
    return { uploading: "Caricamento in corso…", processing: "In preparazione…", ready: "Video pronto", failed: "Errore: ricarica il file" }[v.bunnyStatus ?? "processing"];
  }
  return v.fileName ? "File caricato" : v.externalUrl ? "Link esterno" : "— da caricare";
}

export default async function AdminVideos() {
  await requireAdmin();
  const loaded = await load("videos", "categories");
  const { categories } = loaded;
  let { videos } = loaded;
  // Fallback if Bunny's webhook isn't set up or a call was missed: check the videos still being prepared.
  const pending = videos.filter((v) => v.bunnyId && (v.bunnyStatus === "uploading" || v.bunnyStatus === "processing"));
  if (pending.length) {
    await Promise.all(pending.slice(0, 10).map((v) => refreshBunnyStatus(v.bunnyId!)));
    ({ videos } = await load("videos"));
  }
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
            </tr>
          </thead>
          <tbody>
            {sorted.map((v) => (
              <tr key={v.id} className="border-b border-sand">
                <td className="py-3 pr-4">
                  <Link href={`/admin/video/${v.id}`} className="font-semibold hover:text-clay">{v.title}</Link>
                  <span className="block text-xs text-muted">{v.durationMin} min</span>
                </td>
                <td className="py-3 pr-4">{cat.get(v.categoryId)?.name}</td>
                <td className="py-3 pr-4">{labelOf(LEVELS, v.level)}</td>
                <td className={`py-3 pr-4 ${v.bunnyStatus === "failed" ? "text-clay-dark" : "text-muted"}`}>{sourceLabel(v)}</td>
                <td className="py-3 pr-4">
                  <form action={togglePublished.bind(null, v.id)}>
                    <button className={`tag cursor-pointer ${v.published ? "!text-forest !border-sage" : ""}`}>
                      {v.published ? "Pubblicato" : "Bozza"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
