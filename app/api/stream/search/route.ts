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
      const id = href.match(/\/title\/(tt\d+)/)?.[1];
      const title = clean($(node).text());
      if (!id || title.length < 2 || rows.some((r) => r.imdbId === id)) return;
      const parent = $(node).closest("li");
      const description = clean(parent.text());
      const year = description.match(/(?:19|20)\d{2}/)?.[0] || "";
      rows.push({ id, imdbId: id, title, year, type: mediaType === "tv" ? "tv" : "movie", overview: "", poster: null, source: "IMDb public results", playback_available: false });
    });
    return rows.slice(0, 20);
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
  const publicResults = normalizedScope === "anime" ? [] : await imdbPublicSearch(q, normalizedScope);
  const merged = [...local, ...publicResults].filter((item, index, all) =>
    all.findIndex((candidate) => (candidate.imdbId || candidate.id) === (item.imdbId || item.id)) === index
  );
  return NextResponse.json({ query: q, results: merged.slice(0, 40), total: merged.length, sources: ["Streamivio catalogue", ...(publicResults.length ? ["IMDb public HTML"] : [])] }, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300" },
  });
}
