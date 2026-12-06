import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { load } from "@/lib/db";
import { LEVELS } from "@/lib/options";
import { VideoCard } from "@/components/VideoCard";

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ livello?: string }>;
}) {
  const user = await requireAccess();
  const { slug } = await params;
  const { livello } = await searchParams;
  const { categories, videos } = await load("categories", "videos");
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const all = videos.filter((v) => v.published && v.categoryId === category.id);
  const list = all
    .filter((v) => !livello || v.level === livello)
    .sort((a, b) => LEVELS.findIndex((l) => l.value === a.level) - LEVELS.findIndex((l) => l.value === b.level));

  const filters = [{ value: "", label: "Tutti" }, ...LEVELS];

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <Link href="/area/libreria" className="text-sm text-muted hover:text-clay">← Libreria</Link>
      <h1 className="mt-6 text-4xl md:text-5xl text-forest">{category.name}</h1>
      <p className="mt-4 max-w-2xl text-ink/75">{category.description}</p>

      <div className="mt-10 flex flex-wrap gap-2 border-t border-ink pt-5" role="group" aria-label="Filtra per livello">
        {filters.map((f) => {
          const active = (livello ?? "") === f.value;
          return (
            <Link
              key={f.value}
              href={f.value ? `?livello=${f.value}` : `/area/libreria/${slug}`}
              className={`px-4 py-1.5 text-sm font-semibold border ${active ? "bg-forest text-cream border-forest" : "border-sand hover:border-sage"}`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      {list.length === 0 ? (
        <p className="mt-10 text-muted">Nessun video per questo filtro.</p>
      ) : (
        <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((v, i) => (
            <VideoCard key={v.id} video={v} category={category} index={i + 1} done={user.completedVideoIds.includes(v.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
