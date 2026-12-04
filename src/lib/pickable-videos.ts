import "server-only";
import type { Data } from "./db";
import type { PickableVideo } from "@/components/WorkoutForm";

/** Videos the instructor can put in a workout, grouped in category order. */
export function pickableVideos({ videos, categories }: Pick<Data, "videos" | "categories">): PickableVideo[] {
  const cat = new Map(categories.map((c) => [c.id, c]));
  return [...videos]
    .sort((a, b) => (cat.get(a.categoryId)?.order ?? 99) - (cat.get(b.categoryId)?.order ?? 99) || a.title.localeCompare(b.title))
    .map((v) => ({
      id: v.id,
      title: v.title,
      durationMin: v.durationMin,
      categoryName: cat.get(v.categoryId)?.name ?? "Senza categoria",
      published: v.published,
    }));
}
