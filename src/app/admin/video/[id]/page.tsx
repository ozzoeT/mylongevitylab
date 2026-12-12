import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readData } from "@/lib/db";
import { VideoForm } from "@/components/VideoForm";
import { VideoPlayer } from "@/components/VideoPlayer";
import { DeleteVideoButton } from "@/components/DeleteVideoButton";

export default async function EditVideoPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { videos, categories } = (await readData());
  const video = videos.find((v) => v.id === id);
  if (!video) notFound();

  return (
    <>
      <Link href="/admin/video" className="text-sm text-muted hover:text-clay">← Video</Link>
      <h1 className="mt-4 text-4xl text-forest mb-8">{video.title}</h1>
      <div className="mb-10 max-w-2xl"><VideoPlayer video={video} /></div>
      <VideoForm categories={categories.sort((a, b) => a.order - b.order)} video={video} />
      <div className="mt-14 border-t border-sand pt-6">
        <DeleteVideoButton id={video.id} title={video.title}>Elimina definitivamente questo video</DeleteVideoButton>
      </div>
    </>
  );
}
