import { NextRequest, NextResponse } from "next/server";
import { catalog } from "@/app/data/catalog";
import { searchConsumetAnime } from "@/lib/consumet";

export const runtime = "nodejs";
export const revalidate = 120;

const clean = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
const fold = (v: unknown) => clean(v).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const typeFor = (v: string) => ["tv", "series", "tvshow", "tv show"].includes(v.toLowerCase()) ? "tv" : v.toLowerCase();
const API_BASE = (process.env.STREAMIVIO_API_URL || process.env.NEXT_PUBLIC_STREAMIVIO_API_URL || "https://streamivio-oxem0ygwl-sivanaotieno-techs-projects.vercel.app").replace(/\/+$/, "");

async function backendSearch(query: string, kind: string) {
  try {
    const url = new URL("/open/search", API_BASE);
    url.searchParams.set("q", query);
    url.searchParams.set("kind", kind);
    url.searchParams.set("limit", "30");
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!response.ok) return [];
    const payload = await response.json();
    const rows = Array.isArray(payload) ? payload : Array.isArray(payload.results) ? payload.results : [];
    return rows.map((row: any) => ({
      ...row,
      id: row.id || row.wikidata_id || row.imdb_id || row.title,
      imdbId: row.imdb_id || row.imdbId || null,
      title: row.title || row.name || "Untitled",
      overview: row.overview || row.description || "",
      poster: row.poster_url || row.poster || null,
      type: kind === "series" ? "tv" : kind,
      source: row.provider || "Streamivio API",
      playback_available: false,
      metadata_license: row.metadata_license || "Check source terms",
    }));
  } catch {
    return [];
  }
}

async function animeSearch(query: string) {
  const [consumetRows, anilistRows] = await Promise.all([
    searchConsumetAnime(query),
    (async () => {
      try {
        const response = await fetch("https://graphql.anilist.co", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            query: `query ($search: String) { Page(page: 1, perPage: 30) { media(search: $search, type: ANIME, isAdult: false, sort: SEARCH_MATCH) { id idMal format episodes seasonYear averageScore status genres title { romaji english native } coverImage { large } description(asHtml: false) } } }`,
            variables: { search: query },
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) return [];
        const payload = await response.json();
        return (payload?.data?.Page?.media || []).map((item: any) => ({
          id: `anilist-${item.id}`, anilistId: item.id, malId: item.idMal || null,
          title: item.title?.english || item.title?.romaji || item.title?.native || "Untitled anime",
          alternate_titles: [item.title?.romaji, item.title?.english, item.title?.native].filter(Boolean),
          year: item.seasonYear ? String(item.seasonYear) : "", type: "anime",
          format: item.format || "", episodes: item.episodes || null, overview: item.description || "",
          poster: item.coverImage?.large || null, genres: item.genres || [],
          rating: item.averageScore ? item.averageScore / 10 : null, status: item.status || "",
          source: "AniList", playback_available: false,
        }));
      } catch { return []; }
    })(),
  ]);
  const consumet = consumetRows.map((item) => ({
    id: `consumet-${item.id}`, consumetId: item.id, title: item.title || "Untitled anime",
    alternate_titles: [], year: item.releaseDate || "", type: "anime",
    episodes: item.episodes || null, overview: item.description || "",
    poster: item.image || null, source: "Consumet", playback_available: true,
    playback_provider: "consumet",
  }));
  return [...consumet, ...anilistRows];
}

async function publicDomainSearch(query: string) {
  try {
    const url = new URL("/open/playback/search", API_BASE);
    url.searchParams.set("q", query);
    url.searchParams.set("limit", "20");
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!response.ok) return [];
    const payload = await response.json();
    return (Array.isArray(payload?.results) ? payload.results : []).map((row: any) => ({
      ...row, id: row.id, title: row.title || row.id, type: "movie",
      poster: null, source: "Internet Archive · CC0/Public Domain candidate",
      playback_available: false, playback_endpoint: row.playback_endpoint || `/open/playback/${encodeURIComponent(row.id)}`,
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

  const aliases: Record<string, string> = {
    movies: "movie", series: "tv", documentaries: "documentary",
  };
  const normalizedScope = aliases[scope] || scope;
  const allowed = new Set(["all", "movie", "tv", "anime", "documentary", "kids", "reality", "games"]);
  if (!allowed.has(normalizedScope)) return NextResponse.json({ error: "Unsupported media category." }, { status: 400 });

  const local = catalog
    .filter((item) => normalizedScope === "all" || typeFor(item.type) === normalizedScope ||
      (normalizedScope === "tv" && item.type === "documentary"))
    .filter((item) => fold(item.title).includes(fold(q)) || fold(item.overview).includes(fold(q)) ||
      (item.alternate_titles || []).some((name) => fold(name).includes(fold(q))))
    .map((item) => ({ ...item, imdbId: item.imdbId || null, source: "Streamivio catalogue", playback_available: false }));

  const kinds = normalizedScope === "movie" ? ["movie"] :
    normalizedScope === "tv" ? ["series"] :
    normalizedScope === "documentary" ? ["documentary"] :
    normalizedScope === "anime" ? ["anime"] :
    normalizedScope === "all" ? ["movie", "series"] : [];

  const [metadataGroups, animeRows, freeRows] = await Promise.all([
    Promise.all(kinds.filter(kind => kind !== "anime").map(kind => backendSearch(q, kind))),
    normalizedScope === "anime" || normalizedScope === "all" ? animeSearch(q) : Promise.resolve([]),
    normalizedScope === "movie" || normalizedScope === "all" ? publicDomainSearch(q) : Promise.resolve([]),
  ]);
  const remote = [...metadataGroups.flat(), ...animeRows, ...freeRows];
  const merged = [...local, ...remote].filter((item, index, all) => {
    const key = String(item.imdbId || item.imdb_id || item.anilistId || item.wikidata_id || item.id || fold(item.title));
    return all.findIndex(candidate => String(candidate.imdbId || candidate.imdb_id || candidate.anilistId || candidate.wikidata_id || candidate.id || fold(candidate.title)) === key) === index;
  });

  return NextResponse.json({
    query: q, results: merged.slice(0, 60), total: merged.length,
    sources: [...new Set(["Streamivio catalogue", ...remote.map((item: any) => item.source).filter(Boolean)])],
    playback_note: "Metadata search and playback are separate. Free playback candidates are rechecked for their licence when resolved; commercial titles need an authorised media asset.",
  }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300" } });
}
