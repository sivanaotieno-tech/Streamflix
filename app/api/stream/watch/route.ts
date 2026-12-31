import { NextRequest, NextResponse } from "next/server";
import { catalog } from "@/app/data/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RIGHTS = new Set(["owned", "licensed", "public_domain"]);
const safeUrl = (value: unknown) => {
  if (typeof value !== "string" || value.length > 4096) return false;
  try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password; } catch { return false; }
};

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const id = (p.get("id") || "").trim();
  const title = (p.get("title") || "").trim().toLowerCase();
  const item = catalog.find((entry) => entry.id === id || entry.imdbId === id || (!!title && entry.title.toLowerCase() === title));
  if (!item) return NextResponse.json({ available: false, error: "Title not found in Streamivio catalogue." }, { status: 404 });
  const record = item as typeof item & Record<string, unknown>;
  const rights = String(record.rights_status || "").toLowerCase();
  if (record.distribution_authorized !== true || !RIGHTS.has(rights) || typeof record.rights_reference !== "string" || !record.rights_reference.trim()) {
    return NextResponse.json({ available: false, title: item.title, error: "No authorised direct stream is registered for this title." }, { status: 404 });
  }
  const url = record.video_url;
  if (!safeUrl(url)) return NextResponse.json({ available: false, title: item.title, error: "The authorised stream URL is missing or invalid." }, { status: 404 });
  const path = new URL(url as string).pathname.toLowerCase();
  const format = record.video_format === "hls" || path.endsWith(".m3u8") ? "hls" : record.video_format === "mp4" || path.endsWith(".mp4") ? "mp4" : null;
  if (!format) return NextResponse.json({ available: false, error: "Only MP4 and M3U8 sources are supported." }, { status: 415 });
  return NextResponse.json({ available: true, title: item.title, format, stream_url: url, subtitles: Array.isArray(record.subtitles) ? record.subtitles : [], source: "Streamivio authorised library" }, { headers: { "Cache-Control": "no-store" } });
}
