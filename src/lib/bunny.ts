import "server-only";
import crypto from "node:crypto";
import { setBunnyStatus, type BunnyStatus } from "./db";

// Bunny Stream: video hosting with automatic encoding into several qualities (adaptive HLS streaming).
// Upload goes straight from the instructor's browser to Bunny (TUS, resumable); our server only signs
// short-lived upload permissions and playback links, so video bytes never pass through Render.

const API = "https://video.bunnycdn.com";

export interface BunnyConfig {
  libraryId: string;
  apiKey: string;
  /** Pull zone hostname of the library, e.g. vz-1234abcd-567.b-cdn.net */
  cdnHost: string;
  /** Pull zone "Token Authentication" key: when set, playback links are signed and expire. */
  tokenKey: string | null;
  /** "hls" (our player, default) or "embed" (Bunny's iframe player). */
  playback: "hls" | "embed";
  /** Library "Embed view token authentication" key, used by the embed player. */
  embedTokenKey: string | null;
}

export function bunnyConfig(): BunnyConfig | null {
  const { BUNNY_LIBRARY_ID, BUNNY_API_KEY, BUNNY_CDN_HOSTNAME } = process.env;
  if (!BUNNY_LIBRARY_ID || !BUNNY_API_KEY || !BUNNY_CDN_HOSTNAME) return null;
  return {
    libraryId: BUNNY_LIBRARY_ID,
    apiKey: BUNNY_API_KEY,
    cdnHost: BUNNY_CDN_HOSTNAME.replace(/^https?:\/\//, "").replace(/\/$/, ""),
    tokenKey: process.env.BUNNY_TOKEN_KEY || null,
    playback: process.env.BUNNY_PLAYBACK === "embed" ? "embed" : "hls",
    embedTokenKey: process.env.BUNNY_EMBED_TOKEN_KEY || null,
  };
}

function required() {
  const c = bunnyConfig();
  if (!c) throw new Error("Bunny Stream non è configurato (BUNNY_LIBRARY_ID, BUNNY_API_KEY, BUNNY_CDN_HOSTNAME).");
  return c;
}

async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const c = required();
  const res = await fetch(`${API}/library/${c.libraryId}${path}`, {
    method,
    headers: { AccessKey: c.apiKey, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Bunny ${method} ${path}: HTTP ${res.status}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

/** Creates an empty video on Bunny and returns its guid. */
export async function createBunnyVideo(title: string): Promise<string> {
  const { guid } = await api<{ guid: string }>("POST", "/videos", { title });
  return guid;
}

export async function deleteBunnyVideo(guid: string) {
  try {
    await api("DELETE", `/videos/${guid}`);
  } catch (e) {
    // The record is gone on our side anyway; a leftover file on Bunny is harmless and can be removed from its dashboard.
    console.error("Eliminazione su Bunny non riuscita", e);
  }
}

/**
 * Bunny's video API status: 0 created, 1 uploaded, 2 processing, 3 transcoding, 4 finished, 5 error, 6 upload failed,
 * 7–8 just-in-time encoding steps. Anything not finished or failed counts as still processing.
 */
export function mapBunnyStatus(status: number, encodeProgress?: number): BunnyStatus {
  if (status === 4 || (encodeProgress === 100 && status !== 5 && status !== 6)) return "ready";
  if (status === 5 || status === 6) return "failed";
  if (status === 0) return "uploading";
  return "processing";
}

/**
 * Reads the video's real state from Bunny's API and stores it. Webhook calls only trigger this,
 * so a forged webhook can at most cause a refresh, never change a status.
 */
export async function refreshBunnyStatus(guid: string): Promise<BunnyStatus | null> {
  try {
    const v = await api<{ status: number; encodeProgress?: number }>("GET", `/videos/${guid}`);
    const status = mapBunnyStatus(v.status, v.encodeProgress);
    await setBunnyStatus(guid, status);
    return status;
  } catch (e) {
    console.error("Lettura stato da Bunny non riuscita", e);
    return null;
  }
}

/** Short-lived permission for the browser to upload one file to one video, via TUS. */
export function uploadCredentials(guid: string) {
  const c = required();
  const expire = Math.floor(Date.now() / 1000) + 6 * 3600;
  const signature = crypto.createHash("sha256").update(`${c.libraryId}${c.apiKey}${expire}${guid}`).digest("hex");
  return {
    endpoint: `${API}/tusupload`,
    headers: { AuthorizationSignature: signature, AuthorizationExpire: String(expire), VideoId: guid, LibraryId: c.libraryId },
  };
}

/**
 * Signs a CDN URL with Bunny's token authentication (HMAC-SHA256, "HS256-" tokens), following the reference
 * implementation in github.com/BunnyWay/BunnyCDN.TokenAuthentication. A directory token (`pathAllowed`) is placed
 * in the path so that the HLS segments, requested with relative URLs, inherit it.
 */
export function signCdnUrl(url: string, key: string, expiresInSec: number, pathAllowed?: string) {
  const u = new URL(url);
  const expires = String(Math.floor(Date.now() / 1000) + expiresInSec);
  const params = pathAllowed ? `token_path=${pathAllowed}` : "";
  const hmac = crypto.createHmac("sha256", key);
  hmac.update(pathAllowed || u.pathname);
  hmac.update(expires);
  hmac.update(params);
  const token = "HS256-" + hmac.digest("base64url");
  if (pathAllowed) {
    return `${u.protocol}//${u.host}/bcdn_token=${token}&token_path=${encodeURIComponent(pathAllowed)}&expires=${expires}${u.pathname}`;
  }
  return `${u.protocol}//${u.host}${u.pathname}?token=${token}&expires=${expires}`;
}

const PLAYBACK_TTL = 6 * 3600;

export type BunnyPlayback =
  | { kind: "hls"; src: string; poster: string }
  | { kind: "embed"; src: string; poster: string };

/** Playback links for one video, signed for a few hours when token authentication is on. */
export function bunnyPlayback(guid: string): BunnyPlayback {
  const c = required();
  const base = `https://${c.cdnHost}/${guid}`;
  const poster = c.tokenKey ? signCdnUrl(`${base}/thumbnail.jpg`, c.tokenKey, PLAYBACK_TTL) : `${base}/thumbnail.jpg`;
  if (c.playback === "embed") {
    let src = `https://iframe.mediadelivery.net/embed/${c.libraryId}/${guid}?autoplay=false&preload=true`;
    if (c.embedTokenKey) {
      const expires = Math.floor(Date.now() / 1000) + PLAYBACK_TTL;
      const token = crypto.createHash("sha256").update(`${c.embedTokenKey}${guid}${expires}`).digest("hex");
      src += `&token=${token}&expires=${expires}`;
    }
    return { kind: "embed", src, poster };
  }
  const playlist = `${base}/playlist.m3u8`;
  return { kind: "hls", src: c.tokenKey ? signCdnUrl(playlist, c.tokenKey, PLAYBACK_TTL, `/${guid}/`) : playlist, poster };
}
