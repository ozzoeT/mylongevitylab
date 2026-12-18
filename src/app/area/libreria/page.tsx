import Link from "next/link";
import type { Metadata } from "next";
import { requireAccess } from "@/lib/auth";
import { readData } from "@/lib/db";
import { VideoPoster } from "@/components/Graphics";

export const metadata: Metadata = { title: "Libreria" };

export default async function LibraryPage() {
  const user = await requireAccess();
  const { categories, videos } = (await readData());
  const visible = videos.filter((v) => v.published);

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <p className="eyebrow">Libreria</p>
      <h1 className="mt-4 text-4xl md:text-5xl text-forest">Tutte le categorie</h1>
      <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {categories
          .sort((a, b) => a.order - b.order)
          .map((c, i) => {
            const list = visible.filter((v) => v.categoryId === c.id);
            const minutes = Math.round(list.reduce((s, v) => s + v.durationSec, 0) / 60);
            const done = list.filter((v) => user.completedVideoIds.includes(v.id)).length;
            return (
              <Link key={c.id} href={`/area/libreria/${c.slug}`} className="group block">
                <div className="transition-transform duration-300 group-hover:-translate-y-1">
                  <VideoPoster index={i + 1} label={`${list.length} video`} duration={`${minutes} min`} tone={c.order - 1} />
                </div>
                <h2 className="mt-4 text-2xl group-hover:text-clay transition-colors">{c.name}</h2>
                <p className="mt-2 text-sm text-ink/75 leading-relaxed">{c.description}</p>
                {done > 0 && <p className="mt-2 text-xs font-semibold text-clay">{done} completati</p>}
              </Link>
            );
          })}
      </div>
    </div>
  );
}
