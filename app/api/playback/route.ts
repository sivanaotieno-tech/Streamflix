import { NextRequest, NextResponse } from "next/server";
import { catalog } from "@/app/data/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RIGHTS = new Set(["owned", "licensed", "public_domain"]);
const isHttps = (value: unknown): value is string => {
  if (typeof value !== "string" || value.length > 4096) return false;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const id = (params.get("id") || "").trim();
  const imdbId = (params.get("imdb_id") || params.get("imdbId") || "").trim();
  const title = (params.get("title") || "").trim().toLowerCase();
  const item = catalog.find((entry) =>
    entry.id === id || entry.imdbId === id ||
    (!!imdbId && entry.imdbId === imdbId) ||
    (!!title && entry.title.toLowerCase() === title)
  );
  if (!item) return NextResponse.json({ available: false, error: "Title not found in Streamivio catalogue." }, { status: 404 });

  const record = item as typeof item & Record<string, unknown>;
  const rightsStatus = String(record.rights_status || "").toLowerCase();
  if (record.distribution_authorized !== true || !RIGHTS.has(rightsStatus) ||
      typeof record.rights_reference !== "string" || !record.rights_reference.trim()) {
    return NextResponse.json({
      available: false,
      playback_verified: false,
      error: "No authorised direct stream is registered for this title. Add an owned, licensed or public-domain MP4/M3U8 source to the Streamivio catalogue.",
    }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const stream = record.video_url;
  if (!isHttps(stream)) return NextResponse.json({ available: false, error: "The authorised stream URL is missing or invalid." }, { status: 404 });
  const path = new URL(stream).pathname.toLowerCase();
  const format = record.video_format === "hls" || path.endsWith(".m3u8")
    ? "hls"
    : record.video_format === "mp4" || path.endsWith(".mp4") ? "mp4" : null;
  if (!format) return NextResponse.json({ available: false, error: "Only MP4 and M3U8 sources are supported." }, { status: 415 });

  return NextResponse.json({
    available: true,
    playback_verified: false,
    format,
    stream_url: stream,
    title: item.title,
    source: "Streamivio authorised library",
    subtitles: Array.isArray(record.subtitles) ? record.subtitles : [],
  }, { headers: { "Cache-Control": "no-store" } });
}
