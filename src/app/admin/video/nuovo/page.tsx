import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { readData } from "@/lib/db";
import { VideoForm } from "@/components/VideoForm";

export default async function NewVideoPage() {
  await requireAdmin();
  const categories = (await readData()).categories.sort((a, b) => a.order - b.order);
  return (
    <>
      <Link href="/admin/video" className="text-sm text-muted hover:text-clay">← Video</Link>
      <h1 className="mt-4 text-4xl text-forest mb-8">Nuovo video</h1>
      <VideoForm categories={categories} />
    </>
  );
}
