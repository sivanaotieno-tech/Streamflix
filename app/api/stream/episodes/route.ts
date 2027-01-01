import { NextRequest, NextResponse } from "next/server";
import { catalog } from "@/app/data/catalog";
import { fetchConsumetAnimeInfo } from "@/lib/consumet";

export const revalidate = 300;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const id = (params.get("id") || "").trim();
  const title = (params.get("title") || "").trim().toLowerCase();
  if (!id && !title) return NextResponse.json({ error: "Provide a title ID or title." }, { status: 400 });
  if (id.startsWith("consumet-anilist-")) {
    const audio = (params.get("audio") || "sub").toLowerCase() === "dub" ? "dub" : "sub";
    const info = await fetchConsumetAnimeInfo(id.slice("consumet-anilist-".length), audio === "dub");
    if (!info) return NextResponse.json({ id, title: title || id, seasons: [], audio: [], available: false, message: "Consumet could not load episode metadata for this anime." }, { status: 404 });
    const episodes = Array.isArray(info.episodes) ? info.episodes : [];
    return NextResponse.json({
      id,
      title: info.title,
      type: "anime",
      seasons: episodes.length ? [{ season: 1, episodes }] : [],
      audio: [audio],
      available: episodes.length > 0,
      source: "Consumet · AniList",
      playback_available: false,
      message: "Consumet episode metadata is connected. Direct third-party stream extraction is not enabled; playback needs a licensed or owned source.",
    }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } });
  }
  const item = catalog.find((entry) => entry.id === id || entry.imdbId === id || entry.title.toLowerCase() === title);
  if (!item) return NextResponse.json({ title: title || id, seasons: [], audio: [], available: false, message: "No episode metadata is present in the Streamivio catalogue yet." });
  const raw = item as typeof item & { seasons?: Array<{ season: number; episodes: Array<{ episode: number; title?: string }> }>; episodes?: Array<{ season?: number; episode: number; title?: string; audio?: string }> };
  let seasons = Array.isArray(raw.seasons) ? raw.seasons : [];
  if (!seasons.length && Array.isArray(raw.episodes)) {
    const grouped = new Map<number, Array<{ episode: number; title: string }>>();
    for (const entry of raw.episodes) {
      const s = Number(entry.season || 1);
      if (!Number.isInteger(s) || s < 1 || !Number.isInteger(Number(entry.episode)) || Number(entry.episode) < 1) continue;
      const list = grouped.get(s) || [];
      if (!list.some((x) => x.episode === Number(entry.episode))) list.push({ episode: Number(entry.episode), title: entry.title || "Episode " + entry.episode });
      grouped.set(s, list);
    }
    seasons = Array.from(grouped, ([season, episodes]) => ({ season, episodes: episodes.sort((x, y) => x.episode - y.episode) })).sort((x, y) => x.season - y.season);
  }
  const audio = Array.isArray(raw.episodes) ? Array.from(new Set(raw.episodes.map((entry) => String(entry.audio || "sub").toLowerCase()).filter((value) => value === "sub" || value === "dub"))) : [];
  return NextResponse.json({ id: item.id, title: item.title, type: item.type, seasons, audio, available: seasons.length > 0 });
}
