import { getCurrentUser } from "@/lib/auth";
import { getVideo } from "@/lib/db";
import { refreshBunnyStatus } from "@/lib/bunny";

// Called by the upload form once the browser has finished sending the file to Bunny.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return Response.json({ error: "Non autorizzato." }, { status: 403 });
  const video = await getVideo((await params).id);
  if (!video?.bunnyId) return Response.json({ error: "Video non trovato." }, { status: 404 });
  return Response.json({ status: await refreshBunnyStatus(video.bunnyId) });
}
