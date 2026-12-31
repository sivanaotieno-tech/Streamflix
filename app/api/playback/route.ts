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
  const p = request.nextUrl.searchParams;
  const id = (p.get("id") || "").trim();
  const imdbId = (p.get("imdb_id") || p.get("imdbId") || "").trim();
  const title = (p.get("title") || "").trim().toLowerCase();
  const season = Math.max(1, Number(p.get("season") || 1));
  const episode = Math.max(1, Number(p.get("episode") || 1));
  const audio = (p.get("audio") || "sub").toLowerCase() === "dub" ? "dub" : "sub";
  const item = catalog.find((entry) => entry.id === id || entry.imdbId === id ||
    (!!imdbId && entry.imdbId === imdbId) || (!!title && entry.title.toLowerCase() === title));
  if (!item) return NextResponse.json({ available: false, error: "Title not found in Streamivio catalogue." }, { status: 404 });

  const record = item as typeof item & Record<string, any>;
  const episodeRecords = Array.isArray(record.episodes) ? record.episodes : [];
  const episodeRecord = episodeRecords.find((entry: any) =>
    Number(entry?.season || 1) === season && Number(entry?.episode) === episode &&
    (String(entry?.audio || "sub").toLowerCase() === audio)
  );
  const source = episodeRecord || record;
  const rightsStatus = String(source.rights_status || record.rights_status || "").toLowerCase();
  const authorised = source.distribution_authorized === true || record.distribution_authorized === true;
  const rightsReference = source.rights_reference || record.rights_reference;
  if (!authorised || !RIGHTS.has(rightsStatus) || typeof rightsReference !== "string" || !rightsReference.trim()) {
    return NextResponse.json({ available: false, playback_verified: false,
      error: episodeRecord ? "No authorised source is registered for this episode and audio version." :
      "No authorised direct stream is registered for this title. Add an owned, licensed or public-domain MP4/M3U8 source to the Streamivio catalogue." },
      { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const stream = source.video_url;
  if (!isHttps(stream)) return NextResponse.json({ available: false, error: "The authorised stream URL is missing or invalid." }, { status: 404 });
  const path = new URL(stream).pathname.toLowerCase();
  const format = source.video_format === "hls" || path.endsWith(".m3u8") ? "hls" :
    source.video_format === "mp4" || path.endsWith(".mp4") ? "mp4" : null;
  if (!format) return NextResponse.json({ available: false, error: "Only MP4 and M3U8 sources are supported." }, { status: 415 });
  return NextResponse.json({ available: true, playback_verified: false, format, stream_url: stream,
    title: item.title, season, episode, audio, source: "Streamivio authorised library",
    subtitles: Array.isArray(source.subtitles) ? source.subtitles : [] },
    { headers: { "Cache-Control": "no-store" } });
}
