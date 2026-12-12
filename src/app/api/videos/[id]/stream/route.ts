import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { readData, VIDEO_DIR } from "@/lib/db";
import { getCurrentUser, needsEmailVerification } from "@/lib/auth";
import { accessState } from "@/lib/access";

const TYPES: Record<string, string> = { ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime" };

// Streams uploaded videos with HTTP Range support, only to users with active access.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || needsEmailVerification(user) || !accessState(user).hasAccess) return new Response("Accesso non consentito", { status: 403 });

  const { id } = await params;
  const video = (await readData()).videos.find((v) => v.id === id);
  if (!video?.fileName || (!video.published && user.role !== "ADMIN")) return new Response("Not found", { status: 404 });

  const filePath = path.join(VIDEO_DIR, path.basename(video.fileName));
  if (!fs.existsSync(filePath)) return new Response("Not found", { status: 404 });
  const size = fs.statSync(filePath).size;
  const type = TYPES[path.extname(filePath)] ?? "application/octet-stream";
  const range = request.headers.get("range");

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    const start = match?.[1] ? Number(match[1]) : 0;
    const end = match?.[2] ? Math.min(Number(match[2]), size - 1) : Math.min(start + 4 * 1024 * 1024, size - 1);
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const stream = Readable.toWeb(fs.createReadStream(filePath, { start, end })) as ReadableStream;
    return new Response(stream, {
      status: 206,
      headers: {
        "Content-Type": type,
        "Content-Length": String(end - start + 1),
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, no-store",
      },
    });
  }

  const stream = Readable.toWeb(fs.createReadStream(filePath)) as ReadableStream;
  return new Response(stream, {
    headers: { "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes", "Cache-Control": "private, no-store" },
  });
}
