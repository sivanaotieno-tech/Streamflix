import { NextRequest, NextResponse } from "next/server";
import { catalog } from "@/app/data/catalog";
import * as cheerio from "cheerio";

export const runtime = "nodejs";
export const revalidate = 120;

const clean = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
const fold = (v: unknown) => clean(v).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const typeFor = (v: string) => ["tv", "series", "tvshow", "tv show"].includes(v.toLowerCase()) ? "tv" : v.toLowerCase();

async function imdbPublicSearch(query: string, mediaType: string) {
  const url = new URL("https://www.imdb.com/find/");
  url.searchParams.set("q", query);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Streamivio/1.0)", Accept: "text/html" },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return [];
    const html = await response.text();
    const $ = cheerio.load(html);
    const rows: Array<Record<string, unknown>> = [];
    $("a[href*='/title/tt']").each((_, node) => {
      const href = $(node).attr("href") || "";
      const id = href.match(/\\/title\\/(tt\\d+)/)?.[1];
      const title = clean($(node).text());
      if (!id || title.length < 2 || rows.some((r) => r.imdbId === id)) return;
      const parent = $(node).closest("li");
      const description = clean(parent.text());
      const year = description.match(/(?:19|20)\\d{2}/)?.[0] || "";
      rows.push({ id, imdbId: id, title, year, type: mediaType === "tv" ? "tv" : "movie", overview: "", poster: null, source: "IMDb public results", playback_available: false });
    });
    return rows.slice(0, 20);
  } catch {
    return [];
  }
}

async function aniListSearch(query: string) {
  const graphql = `query ($search: String) {
    Page(page: 1, perPage: 20) {
      media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
        id idMal format episodes seasonYear averageScore status genres
        title { romaji english native }
        coverImage { large }
        description(asHtml: false)
      }
    }
  }`;
  try {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: graphql, variables: { search: query } }),
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 300 },
    });
    if (!response.ok) return [];
    const payload = await response.json();
    const media = payload?.data?.Page?.media;
    if (!Array.isArray(media)) return [];
    return media.map((item: any) => ({
      id: `anilist-${item.id}`,
      anilistId: item.id,
      malId: item.idMal ?? null,
      imdbId: null,
      title: item.title?.english || item.title?.romaji || item.title?.native || "Untitled anime",
      alternate_titles: [item.title?.romaji, item.title?.english, item.title?.native].filter(Boolean),
      year: item.seasonYear ? String(item.seasonYear) : "",
      type: "anime",
      format: item.format || "",
      episodes: item.episodes ?? null,
      overview: clean(item.description || ""),
      poster: item.coverImage?.large || null,
      genres: Array.isArray(item.genres) ? item.genres : [],
      score: item.averageScore ?? null,
      status: item.status || "",
      source: "AniList",
      playback_available: false,
    }));
  } catch {
    return [];
  }
}
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = clean(params.get("q"));
  const scope = clean(params.get("type") || params.get("scope") || "all").toLowerCase();
  if (q.length < 2 || q.length > 100) return NextResponse.json({ error: "Enter a title with 2–100 characters." }, { status: 400 });
  const allowed = new Set(["all", "movie", "movies", "tv", "series", "anime"]);
  if (!allowed.has(scope)) return NextResponse.json({ error: "Unsupported media category." }, { status: 400 });
  const normalizedScope = scope === "movies" ? "movie" : scope === "series" ? "tv" : scope;
  const local = catalog
    .filter((item) => normalizedScope === "all" || typeFor(item.type) === normalizedScope || (normalizedScope === "tv" && item.type === "documentary"))
    .filter((item) => fold(item.title).includes(fold(q)) || fold(item.overview).includes(fold(q)) || (item.alternate_titles || []).some((name) => fold(name).includes(fold(q))))
    .map((item) => ({ ...item, imdbId: item.imdbId || null, source: "Streamivio catalogue", playback_available: false }));

  const [imdbResults, animeResults] = await Promise.all([
    normalizedScope === "anime" ? Promise.resolve([]) : imdbPublicSearch(q, normalizedScope === "tv" ? "tv" : "movie"),
    normalizedScope === "anime" || normalizedScope === "all" ? aniListSearch(q) : Promise.resolve([]),
  ]);
  const merged = [...local, ...imdbResults, ...animeResults].filter((item, index, all) =>
    all.findIndex((candidate) => {
      const a = candidate.imdbId || candidate.anilistId || candidate.id;
      const b = item.imdbId || item.anilistId || item.id;
      return a === b;
    }) === index
  );
  return NextResponse.json({
    query: q,
    results: merged.slice(0, 60),
    total: merged.length,
    sources: ["Streamivio catalogue", ...(imdbResults.length ? ["IMDb public results"] : []), ...(animeResults.length ? ["AniList"] : [])],
    playback_note: "Search results provide metadata only. Playback is shown as available only after an authorised stream is configured and verified."
  }, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300" },
  });
}
