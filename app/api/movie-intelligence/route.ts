import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 21600;

type AnyRecord = Record<string, any>;
type Movie = {
  id: string;
  title: string;
  year: string;
  poster: string | null;
  rank?: number;
  releaseDate?: string;
  countriesTrending?: string[];
  globalScore?: number;
  source: string;
};

const COUNTRIES = [
  ["US", "United States"], ["GB", "United Kingdom"], ["IN", "India"],
  ["JP", "Japan"], ["KR", "South Korea"], ["CA", "Canada"],
  ["AU", "Australia"], ["BR", "Brazil"], ["MX", "Mexico"],
  ["NG", "Nigeria"], ["KE", "Kenya"], ["ZA", "South Africa"],
  ["DE", "Germany"], ["FR", "France"], ["PH", "Philippines"],
  ["ID", "Indonesia"], ["TR", "Türkiye"], ["ES", "Spain"],
];

const headers = {
  "User-Agent": "Mozilla/5.0 (compatible; StreamivioDiscovery/1.0; +https://streamivio.com)",
  "Accept": "text/html,application/json,application/rss+xml,application/xml;q=0.9,*/*;q=0.8",
};

function walk(value: unknown, visit: (row: AnyRecord) => void, depth = 0) {
  if (depth > 18 || !value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit, depth + 1);
    return;
  }
  const row = value as AnyRecord;
  visit(row);
  for (const child of Object.values(row)) walk(child, visit, depth + 1);
}

function readTitle(row: AnyRecord): string {
  const value = row.titleText?.text ?? row.titleText ?? row.title ?? row.name ?? row.originalTitle;
  return typeof value === "string" ? value.trim() : "";
}

function readPoster(row: AnyRecord): string | null {
  const value = row.primaryImage?.url ?? row.image?.url ?? row.imageUrl ?? row.poster;
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "m.media-amazon.com" || url.hostname.endsWith(".media-amazon.com")) ? url.toString() : null;
  } catch { return null; }
}

async function readImdbPage(url: string): Promise<AnyRecord | null> {
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000), next: { revalidate: 21600 } });
    if (!response.ok) return null;
    const html = await response.text();
    const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/i);
    if (match) return JSON.parse(match[1]) as AnyRecord;
    const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    for (const item of jsonLd) {
      try { return JSON.parse(item[1]) as AnyRecord; } catch { /* continue */ }
    }
  } catch { /* upstream can rate-limit or change markup */ }
  return null;
}

async function getPopularMovies(): Promise<Movie[]> {
  const data = await readImdbPage("https://www.imdb.com/chart/moviemeter/");
  if (!data) return [];
  const found: Movie[] = [];
  const seen = new Set<string>();
  walk(data, (row) => {
    const id = typeof row.id === "string" ? row.id : typeof row.titleId === "string" ? row.titleId : "";
    const title = readTitle(row);
    if (!/^tt\d+$/i.test(id) || !title || seen.has(id)) return;
    const type = String(row.titleType?.id ?? row.titleType ?? row.qid ?? "").toLowerCase();
    if (type && !type.includes("movie") && !type.includes("film")) return;
    seen.add(id);
    const yearValue = row.releaseYear?.year ?? row.year ?? row.releaseDate?.year ?? "";
    found.push({
      id, title,
      year: String(yearValue).match(/\d{4}/)?.[0] ?? "",
      poster: readPoster(row),
      source: "IMDb Movie Meter",
    });
  });
  return found.slice(0, 100);
}

function cleanXml(value: string): string {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}

async function getRegionalTrends(): Promise<Map<string, string[]>> {
  const counts = new Map<string, string[]>();
  await Promise.all(COUNTRIES.map(async ([code, country]) => {
    try {
      const response = await fetch("https://trends.google.com/trending/rss?geo=" + code, {
        headers: { ...headers, Accept: "application/rss+xml,application/xml,text/xml" },
        signal: AbortSignal.timeout(7000),
        next: { revalidate: 21600 },
      });
      if (!response.ok) return;
      const xml = await response.text();
      const titles = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((match) => {
        const title = match[1].match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "";
        return cleanXml(title).toLowerCase();
      });
      for (const title of titles) {
        if (!title) continue;
        const list = counts.get(title) ?? [];
        if (!list.includes(country)) list.push(country);
        counts.set(title, list);
      }
    } catch { /* one country failing must not stop the other regions */ }
  }));
  return counts;
}

function scoreTrending(movies: Movie[], regional: Map<string, string[]>): Movie[] {
  const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return movies.map((movie, index) => {
    const title = normalized(movie.title);
    const countries = [...regional.entries()]
      .filter(([trend]) => trend === title || trend.includes(title) || title.includes(trend))
      .flatMap(([, names]) => names);
    const uniqueCountries = [...new Set(countries)];
    const chartScore = Math.max(0, 100 - index);
    const regionalScore = Math.min(100, uniqueCountries.length * 12);
    return {
      ...movie,
      rank: index + 1,
      countriesTrending: uniqueCountries,
      globalScore: Math.round(chartScore * 0.75 + regionalScore * 0.25),
    };
  }).sort((a, b) => (b.globalScore ?? 0) - (a.globalScore ?? 0) || (a.rank ?? 999) - (b.rank ?? 999)).slice(0, 50);
}

function extractReleaseDate(row: AnyRecord): string | null {
  const raw = row.releaseDate ?? row.release_date ?? row.datePublished ?? row.dateCreated;
  if (typeof raw === "string") {
    const date = new Date(raw);
    if (!Number.isNaN(date.getTime())) return date.toISOString().slice(0, 10);
  }
  if (raw && typeof raw === "object") {
    const year = Number(raw.year), month = Number(raw.month), day = Number(raw.day);
    if (year && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
    }
  }
  return null;
}

async function getUpcomingMovies(): Promise<Movie[]> {
  const data = await readImdbPage("https://www.imdb.com/calendar/");
  if (!data) return [];
  const today = new Date().toISOString().slice(0, 10);
  const found = new Map<string, Movie>();
  walk(data, (row) => {
    const id = typeof row.id === "string" ? row.id : typeof row.titleId === "string" ? row.titleId : "";
    const title = readTitle(row);
    const date = extractReleaseDate(row);
    if (!/^tt\d+$/i.test(id) || !title || !date || date < today) return;
    const type = String(row.titleType?.id ?? row.titleType ?? row.qid ?? "").toLowerCase();
    if (type && !type.includes("movie") && !type.includes("film")) return;
    if (!found.has(id)) found.set(id, {
      id, title, year: date.slice(0, 4), releaseDate: date,
      poster: readPoster(row), source: "IMDb Release Calendar",
    });
  });
  return [...found.values()].sort((a, b) => String(a.releaseDate).localeCompare(String(b.releaseDate))).slice(0, 300);
}

export async function GET() {
  const generatedAt = new Date().toISOString();
  const [popular, upcoming, regional] = await Promise.all([
    getPopularMovies(),
    getUpcomingMovies(),
    getRegionalTrends(),
  ]);
  const trending = scoreTrending(popular, regional);
  const trendCountries = [...new Set([...regional.values()].flat())];
  return NextResponse.json({
    ok: true,
    generatedAt,
    refreshIntervalHours: 6,
    sources: {
      popularity: popular.length ? "IMDb global Movie Meter chart" : "Unavailable",
      regionalSignals: regional.size ? "Google Trends country RSS feeds" : "Unavailable",
      upcoming: upcoming.length ? "IMDb release calendar" : "Unavailable",
    },
    coverage: { countriesChecked: COUNTRIES.length, countriesWithSignals: trendCountries.length, regionalSignals: regional.size },
    trending,
    upcoming,
    notices: [
      "Worldwide trending is an evidence-based discovery ranking, not a complete measure of every streaming service's private viewing figures.",
      "Google Trends RSS is used as a regional search-interest cross-check; IMDb Movie Meter supplies the primary global popularity order.",
      "Release dates can vary by country and may change. Verify local theatrical and streaming availability before publishing a date as final.",
    ],
  }, {
    headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" },
  });
}
