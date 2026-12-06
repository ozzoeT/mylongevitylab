import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { load } from "@/lib/db";
import { VideoForm } from "@/components/VideoForm";
import { storageMode } from "@/lib/video-upload";
import { VideoPlayer } from "@/components/VideoPlayer";
import { deleteVideo } from "@/app/actions/admin";

export default async function EditVideoPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { videos, categories } = await load("videos", "categories");
  const video = videos.find((v) => v.id === id);
  if (!video) notFound();

  return (
    <>
      <Link href="/admin/video" className="text-sm text-muted hover:text-clay">← Video</Link>
      <h1 className="mt-4 text-4xl text-forest mb-8">{video.title}</h1>
      <div className="mb-10 max-w-2xl"><VideoPlayer video={video} /></div>
      <VideoForm categories={categories.sort((a, b) => a.order - b.order)} video={video} storage={storageMode()} />
      <form action={deleteVideo.bind(null, video.id)} className="mt-14 border-t border-sand pt-6">
        <button className="text-sm text-clay-dark underline underline-offset-4 cursor-pointer">Elimina definitivamente questo video</button>
      </form>
    </>
  );
}
