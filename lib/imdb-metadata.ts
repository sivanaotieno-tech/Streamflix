type ImdbSuggestion = {
  id?: unknown;
  l?: unknown;
  qid?: unknown;
  y?: unknown;
  i?: { imageUrl?: unknown };
  s?: unknown;
};

type ImdbSuggestionPayload = { d?: unknown };

export type ImdbTitleMatch = {
  imdbId: string;
  title: string;
  year: string;
  type: string;
  poster: string | null;
  cast: string[];
};

export type ImdbTitleMetadata = {
  id?: string;
  imdb_id?: string;
  name?: string;
  title?: string;
  type?: string;
  year?: string;
  poster?: string;
  background?: string;
  backdrop?: string;
  logo?: string;
  description?: string;
  imdbRating?: string | number;
  genre?: string[];
  cast?: string[];
  director?: string[];
  runtime?: string;
  country?: string;
  awards?: string;
  videos?: ImdbEpisode[];
};

export type ImdbEpisode = {
  season: number;
  episode: number;
  title: string;
};

const normalize = (value: unknown) =>
  String(value ?? "").replace(/\s*\(\d{4}\)\s*$/, "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");

export function isAllowedMetadataImage(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      (url.hostname === "m.media-amazon.com" ||
        url.hostname === "image.tmdb.org" ||
        url.hostname === "images.metahub.space" ||
        url.hostname.endsWith(".ssl-images-amazon.com"));
  } catch {
    return false;
  }
}

export async function resolveImdbTitle(
  title: string,
  year: string,
  type: string,
  requestedImdbId = "",
): Promise<ImdbTitleMatch | null> {
  const first = Array.from(title)[0]?.toLowerCase() || "";
  if (!first) return null;
  const url = "https://v2.sg.media-imdb.com/suggestion/" + encodeURIComponent(first) + "/" + encodeURIComponent(title) + ".json";
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 Streamivio/1.0" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return null;
    const payload = await response.json() as ImdbSuggestionPayload;
    const results = Array.isArray(payload?.d) ? payload.d as ImdbSuggestion[] : [];
    const wanted = normalize(title);
    const isTv = ["tv", "anime", "documentary", "documentaries", "kids", "reality", "series", "tvshow", "tv show", "tvseries"].includes(type.toLowerCase());
    const match = results.find((item) => {
      const imdbId = typeof item?.id === "string" ? item.id : "";
      if (requestedImdbId && imdbId.toLowerCase() === requestedImdbId.toLowerCase()) return true;
      if (!/^tt\d+$/i.test(imdbId) || normalize(item?.l) !== wanted) return false;
      const qid = String(item.qid || "").toLowerCase();
      if (isTv && qid && !["tvseries", "tvminiseries"].includes(qid)) return false;
      if (!isTv && qid && !["movie", "tvmovie", "short"].includes(qid)) return false;
      const candidateYear = item.y ? String(item.y).match(/\d{4}/)?.[0] : "";
      return !year || !candidateYear || candidateYear === year;
    });
    if (!match || typeof match.id !== "string" || !/^tt\d+$/i.test(match.id)) return null;
    const rawPoster = typeof match.i?.imageUrl === "string" ? match.i.imageUrl : "";
    const cast = typeof match.s === "string"
      ? match.s.split(",").map((name) => name.trim()).filter(Boolean).slice(0, 12)
      : [];
    return {
      imdbId: match.id,
      title: typeof match.l === "string" ? match.l : title,
      year: match.y ? String(match.y).match(/\d{4}/)?.[0] || "" : "",
      type: String(match.qid || ""),
      poster: isAllowedMetadataImage(rawPoster) ? rawPoster : null,
      cast,
    };
  } catch (error) {
    console.error("Streamivio IMDb title lookup failed:", error);
    return null;
  }
}

export async function getImdbMetadata(imdbId: string, type: string): Promise<ImdbTitleMetadata | null> {
  if (!/^tt\d+$/i.test(imdbId)) return null;
  const mediaType = ["tv", "anime", "documentary", "documentaries", "kids", "reality", "series", "tvshow"].includes(type.toLowerCase())
    ? "series"
    : "movie";
  try {
    const response = await fetch(`https://v3-cinemeta.strem.io/meta/${mediaType}/${encodeURIComponent(imdbId)}.json`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return null;
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") return null;
    const meta = (payload as { meta?: unknown }).meta;
    if (!meta || typeof meta !== "object") return null;
    const result = meta as ImdbTitleMetadata;
    const resultId = result.imdb_id || result.id;
    if (resultId && resultId.toLowerCase() !== imdbId.toLowerCase()) return null;
    const videos = Array.isArray(result.videos)
      ? result.videos.flatMap((video) => {
          if (!video || typeof video !== "object") return [];
          const record = video as Record<string, unknown>;
          const season = Number(record.season);
          const episode = Number(record.episode ?? record.number);
          if (!Number.isSafeInteger(season) || season < 1 || !Number.isSafeInteger(episode) || episode < 1) return [];
          const title = typeof record.title === "string"
            ? record.title
            : typeof record.name === "string"
              ? record.name
              : "";
          return [{ season, episode, title }];
        }).slice(0, 2000)
      : [];
    return { ...result, videos };
  } catch (error) {
    console.error("Streamivio IMDb details lookup failed:", error);
    return null;
  }
}
