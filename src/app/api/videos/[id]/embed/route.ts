import { readData } from "@/lib/db";
import { getCurrentUser, needsEmailVerification } from "@/lib/auth";
import { accessState } from "@/lib/access";
import { signedEmbedUrl } from "@/lib/bunny";

// Iframe target for Bunny videos: checks access, then redirects to a short-lived signed player URL.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || needsEmailVerification(user) || !accessState(user).hasAccess) return new Response("Accesso non consentito", { status: 403 });

  const { id } = await params;
  const video = (await readData()).videos.find((v) => v.id === id);
  if (!video?.bunnyId || (!video.published && user.role !== "ADMIN")) return new Response("Not found", { status: 404 });

  const autoplay = new URL(request.url).searchParams.get("guided") === "1";
  const url = signedEmbedUrl(video.bunnyId, { autoplay });
  if (!url) return new Response("Video non disponibile", { status: 503 });
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } });
}
