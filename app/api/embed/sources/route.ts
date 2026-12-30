import { NextRequest, NextResponse } from "next/server";
import { buildPlaybackProviders } from "@/lib/playback-providers";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const type = (q.get("type") || "").toLowerCase();
  const rawId = (q.get("id") || "").trim();
  if (!rawId || !["movie", "tv", "anime"].includes(type)) {
    return NextResponse.json({ error: "Provide type=movie|tv|anime and an IMDb, TMDB, or anime ID." }, { status: 400 });
  }

  const imdbId = (q.get("imdbId") || (/^tt\\d{5,12}$/i.test(rawId) ? rawId : "")).trim();
  const tmdbId = (q.get("tmdbId") || (/^\\d{1,12}$/.test(rawId) ? rawId : "")).trim();
  const animeId = (q.get("animeId") || (type === "anime" ? rawId : "")).trim();
  const seasonValue = Number(q.get("season") || 1);
  const episodeValue = Number(q.get("episode") || 1);
  const season = Number.isSafeInteger(seasonValue) && seasonValue > 0 ? seasonValue : 1;
  const episode = Number.isSafeInteger(episodeValue) && episodeValue > 0 ? episodeValue : 1;
  const kind = type === "movie" ? "movie" : "tv";

  const sources = buildPlaybackProviders({
    imdbId,
    tmdbId,
    animeId,
    kind,
    isAnime: type === "anime",
    season,
    episode,
    audio: q.get("audio") === "dub" ? "dub" : "sub",
  });

  return NextResponse.json({
    type,
    id: rawId,
    imdbId: imdbId || null,
    tmdbId: tmdbId || null,
    animeId: animeId || null,
    season: kind === "tv" ? season : null,
    episode: kind === "tv" ? episode : null,
    sources,
    message: sources.length ? "Provider embed URLs generated. Availability and playback depend on each provider and title." : "No compatible provider ID was supplied for this title.",
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
