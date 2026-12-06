import crypto from "node:crypto";
import { getVideoByBunnyId } from "@/lib/db";
import { refreshBunnyStatus } from "@/lib/bunny";

// Bunny Stream calls this URL whenever a video changes state (uploaded, encoding, ready, failed).
// Set it in the library's settings as https://<site>/api/bunny/webhook?secret=<BUNNY_WEBHOOK_SECRET>.
// The payload is only used to know *which* video changed: its state is re-read from Bunny's API.
export async function POST(request: Request) {
  const expected = process.env.BUNNY_WEBHOOK_SECRET;
  const given = new URL(request.url).searchParams.get("secret") ?? "";
  if (expected) {
    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return new Response("Forbidden", { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { VideoGuid?: string } | null;
  const guid = body?.VideoGuid;
  if (!guid || !/^[\w-]{8,64}$/.test(guid)) return new Response("Bad request", { status: 400 });
  if (await getVideoByBunnyId(guid)) await refreshBunnyStatus(guid);
  return new Response("ok");
}
