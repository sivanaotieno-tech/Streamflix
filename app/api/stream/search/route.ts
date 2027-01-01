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
  const rows = await searchConsumetAnime(query);
  return rows.map((item) => ({
    id: `consumet-anilist-${item.id}`,
    consumetId: item.id,
    title: item.title,
    alternate_titles: [],
    year: item.releaseDate || "",
    type: "anime",
    format: item.format || "",
    episodes: item.episodes || null,
    overview: item.description || "",
    poster: item.image || null,
    genres: item.genres || [],
    status: item.status || "",
    malId: item.malId || null,
    source: "Consumet · AniList metadata",
    playback_available: false,
    playback_provider: "consumet",
    playback_note: "Metadata is available. Playback requires a separately verified authorised media source.",
  }));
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

async function internetArchiveSearch(query: string) {
  try {
    const url = new URL("https://archive.org/advancedsearch.php");
    url.searchParams.set("q", 'title:"' + query.replace(/["\\\\]/g, " ") + '" AND mediatype:movies');
    url.searchParams.append("fl[]", "identifier");
    url.searchParams.append("fl[]", "title");
    url.searchParams.append("fl[]", "year");
    url.searchParams.append("fl[]", "licenseurl");
    url.searchParams.set("rows", "15");
    url.searchParams.set("output", "json");
    const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return [];
    const payload = await response.json();
    const docs = Array.isArray(payload?.response?.docs) ? payload.response.docs : [];
    return docs.filter((row: any) => {
      const license = String(row.licenseurl || "").toLowerCase();
      return license.includes("creativecommons.org/publicdomain/mark/1.0") || license.includes("creativecommons.org/publicdomain/zero/1.0");
    }).map((row: any) => ({ id: "ia-" + row.identifier, title: row.title || row.identifier, year: row.year || "", type: "movie", poster: "https://archive.org/services/img/" + encodeURIComponent(row.identifier), source: "Internet Archive · Public Domain", playback_available: true, playback_endpoint: "/api/playback?id=" + encodeURIComponent("ia-" + row.identifier) }));
  } catch (error) { console.error("[Internet Archive] Search failed:", error); return []; }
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

  const [metadataGroups, animeRows, freeRows, archiveRows] = await Promise.all([
    Promise.all(kinds.filter(kind => kind !== "anime").map(kind => backendSearch(q, kind))),
    normalizedScope === "anime" || normalizedScope === "all" ? animeSearch(q) : Promise.resolve([]),
    normalizedScope === "movie" || normalizedScope === "all" ? publicDomainSearch(q) : Promise.resolve([]),
    normalizedScope === "movie" || normalizedScope === "all" ? internetArchiveSearch(q) : Promise.resolve([]),
  ]);
  const remote = [...metadataGroups.flat(), ...animeRows, ...freeRows, ...archiveRows];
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
