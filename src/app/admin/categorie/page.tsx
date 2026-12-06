import { requireAdmin } from "@/lib/auth";
import { load } from "@/lib/db";
import { CategoryForm } from "@/components/CategoryForm";
import { deleteCategory } from "@/app/actions/admin";

export default async function AdminCategories() {
  await requireAdmin();
  const { categories, videos } = await load("categories", "videos");
  return (
    <>
      <p className="eyebrow">Struttura</p>
      <h1 className="mt-3 text-4xl text-forest">Categorie</h1>
      <p className="mt-2 text-sm text-muted max-w-xl">
        Gli obiettivi collegati determinano quale categoria viene consigliata a ciascun iscritto dopo il questionario.
      </p>

      <div className="mt-10 space-y-4">
        {categories.sort((a, b) => a.order - b.order).map((c) => {
          const n = videos.filter((v) => v.categoryId === c.id).length;
          return (
            <details key={c.id} className="panel p-5">
              <summary className="cursor-pointer flex justify-between gap-4">
                <span className="font-serif text-xl">{c.name}</span>
                <span className="text-sm text-muted">{n} video</span>
              </summary>
              <div className="mt-5">
                <CategoryForm category={c} />
                {n === 0 && (
                  <form action={deleteCategory.bind(null, c.id)} className="mt-4">
                    <button className="text-sm text-clay-dark underline underline-offset-4 cursor-pointer">Elimina categoria</button>
                  </form>
                )}
              </div>
            </details>
          );
        })}
      </div>

      <section className="mt-12 border-t border-ink pt-6">
        <h2 className="text-2xl text-forest mb-5">Nuova categoria</h2>
        <CategoryForm />
      </section>
    </>
  );
}
