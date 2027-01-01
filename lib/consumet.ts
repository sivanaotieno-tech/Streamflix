import { ANIME } from "@consumet/extensions";

export type ConsumetAnimeResult = {
  id: string;
  title: string;
  image?: string;
  url?: string;
  releaseDate?: string;
  subOrDub?: string;
  episodes?: number;
  description?: string;
};

const gogoanime = new ANIME.Gogoanime();

function secureMediaUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 4096) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export async function searchConsumetAnime(query: string): Promise<ConsumetAnimeResult[]> {
  const term = query.trim();
  if (term.length < 2 || term.length > 100) return [];
  try {
    const response = await gogoanime.search(term);
    const results = Array.isArray(response?.results) ? response.results : [];
    return results.map((item: any) => ({
      id: String(item.id || item.url || ""),
      title: String(item.title || item.name || "Untitled anime"),
      image: item.image || item.cover || undefined,
      url: item.url || undefined,
      releaseDate: item.releaseDate || item.releaseDateString || undefined,
      subOrDub: item.subOrDub || undefined,
      episodes: Number.isFinite(Number(item.episodes)) ? Number(item.episodes) : undefined,
      description: item.description || undefined,
    })).filter((item: ConsumetAnimeResult) => Boolean(item.id));
  } catch (error) {
    console.error("[Consumet] Anime search failed:", error);
    return [];
  }
}

export async function resolveConsumetAnime(id: string, episodeNumber: number, audio: "sub" | "dub") {
  if (!id || id.length > 500 || !Number.isInteger(episodeNumber) || episodeNumber < 1 || episodeNumber > 5000) {
    return null;
  }

  try {
    const info: any = await gogoanime.fetchAnimeInfo(id);
    const episodes = Array.isArray(info?.episodes) ? info.episodes : [];
    const selected = episodes.find((entry: any) => Number(entry.number) === episodeNumber) || episodes[episodeNumber - 1];
    if (!selected?.id) return null;

    const result: any = await gogoanime.fetchEpisodeSources(String(selected.id));
    const sources = Array.isArray(result?.sources) ? result.sources : [];
    const safeSources = sources.filter((source: any) => secureMediaUrl(source?.url));
    const preferred = safeSources.find((source: any) =>
      source.isM3U8 === true || String(source.type || "").toLowerCase().includes("m3u8") ||
      /\.m3u8(?:$|\?)/i.test(source.url)
    ) || safeSources.find((source: any) =>
      String(source.type || "").toLowerCase().includes("mp4") || /\.mp4(?:$|\?)/i.test(source.url)
    ) || safeSources[0];

    if (!preferred?.url) return null;
    const sourceUrl = new URL(preferred.url);
    const format = preferred.isM3U8 === true || /\.m3u8(?:$|\?)/i.test(sourceUrl.href) ||
      String(preferred.type || "").toLowerCase().includes("m3u8") ? "hls" : "mp4";
    const actualAudio = String(info?.subOrDub || "").toLowerCase() === "dub" ? "dub" : audio;

    return {
      available: true,
      playback_verified: false,
      format,
      stream_url: sourceUrl.toString(),
      title: selected.title || `${info?.title || "Anime"} · Episode ${episodeNumber}`,
      season: 1,
      episode: episodeNumber,
      audio: actualAudio,
      source: "Consumet · Gogoanime",
      provider_id: "consumet",
      engine: "DOOM",
      subtitles: Array.isArray(result?.subtitles) ? result.subtitles : [],
      headers: result?.headers && typeof result.headers === "object" ? result.headers : {},
      notice: "Stream link resolved by the Consumet library. Availability depends on the upstream source.",
    };
  } catch (error) {
    console.error("[Consumet] Episode resolution failed:", error);
    return null;
  }
}
