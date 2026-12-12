import crypto from "node:crypto";

const API = "https://video.bunnycdn.com";

function config() {
  const libraryId = process.env.BUNNY_LIBRARY_ID;
  const apiKey = process.env.BUNNY_API_KEY;
  const tokenKey = process.env.BUNNY_TOKEN_KEY;
  if (!libraryId || !apiKey || !tokenKey) return null;
  return { libraryId, apiKey, tokenKey };
}

export const bunnyConfigured = () => config() !== null;

/** Creates the video entry on Bunny Stream and streams the file to it. Returns the Bunny video id (guid). */
export async function uploadToBunny(file: File, title: string): Promise<string> {
  const c = config();
  if (!c) throw new Error("Bunny non configurato");
  const headers = { AccessKey: c.apiKey };

  const created = await fetch(`${API}/library/${c.libraryId}/videos`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!created.ok) throw new Error(`Bunny: creazione video fallita (${created.status})`);
  const { guid } = (await created.json()) as { guid: string };

  const upload = await fetch(`${API}/library/${c.libraryId}/videos/${guid}`, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/octet-stream", "Content-Length": String(file.size) },
    body: file.stream() as never,
    // Required by Node's fetch when the body is a stream.
    duplex: "half",
  } as RequestInit);
  if (!upload.ok) {
    await deleteFromBunny(guid);
    throw new Error(`Bunny: upload fallito (${upload.status})`);
  }
  return guid;
}

export async function deleteFromBunny(guid: string): Promise<void> {
  const c = config();
  if (!c) return;
  await fetch(`${API}/library/${c.libraryId}/videos/${encodeURIComponent(guid)}`, {
    method: "DELETE",
    headers: { AccessKey: c.apiKey },
  }).catch(() => {});
}

/** Embed URL signed with the token key; it stops working after `ttlSec` seconds. */
export function signedEmbedUrl(guid: string, opts: { autoplay?: boolean; ttlSec?: number } = {}): string | null {
  const c = config();
  if (!c) return null;
  const expires = Math.floor(Date.now() / 1000) + (opts.ttlSec ?? 4 * 60 * 60);
  const token = crypto.createHash("sha256").update(c.tokenKey + guid + expires).digest("hex");
  const q = new URLSearchParams({ token, expires: String(expires), autoplay: opts.autoplay ? "true" : "false", preload: "true" });
  return `https://iframe.mediadelivery.net/embed/${c.libraryId}/${guid}?${q}`;
}
