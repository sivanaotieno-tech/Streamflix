const base = () => (process.env.CONSUMET_API_URL || "").trim().replace(/\\/+$/, "");

async function consumet<T>(path: string): Promise<T | null> {
  const origin = base();
  if (!origin) return null;
  let url: URL;
  try {
    url = new URL(origin);
    if (url.protocol !== "https:" && url.hostname !== "localhost") return null;
  } catch { return null; }
  try {
    const response = await fetch(new URL(path.replace(/^\\/+/, ""), origin + "/"), {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch { return null; }
}

export type ConsumetAnimeResult = {
  id: string; title: string; image?: string; url?: string; releaseDate?: string;
  subOrDub?: string; episodes?: number; description?: string;
};

export async function searchConsumetAnime(query: string): Promise<ConsumetAnimeResult[]> {
  const data = await consumet<{ results?: ConsumetAnimeResult[] }>(
    `anime/gogoanime/${encodeURIComponent(query)}?page=1`
  );
  return Array.isArray(data?.results) ? data.results : [];
}

export async function resolveConsumetAnimeEpisode(id: string, episodeNumber: number, audio: "sub" | "dub") {
  const info = await consumet<{ episodes?: Array<{ id: string; number: number; title?: string; isFiller?: boolean }> }>(
    `anime/gogoanime/info/${encodeURIComponent(id)}`
  );
  const episodes = Array.isArray(info?.episodes) ? info.episodes : [];
  const selected = episodes.find((entry) => Number(entry.number) === episodeNumber) || episodes[episodeNumber - 1];
  if (!selected?.id) return null;
  const watch = await consumet<{ sources?: Array<{ url: string; type?: string; quality?: string; isM3U8?: boolean }>; headers?: Record<string, string>; download?: string }>(
    `anime/gogoanime/watch/${encodeURIComponent(selected.id)}`
  );
  const sources = Array.isArray(watch?.sources) ? watch.sources : [];
  const preferred = sources.find((source) => {
    try {
      const url = new URL(source.url);
      return url.protocol === "https:" && (source.isM3U8 || /\\.m3u8(?:$|\\?)/i.test(url.href));
    } catch { return false; }
  }) || sources.find((source) => {
    try {
      const url = new URL(source.url);
      return url.protocol === "https:" && /\\.mp4(?:$|\\?)/i.test(url.href);
    } catch { return false; }
  });
  if (!preferred) return null;
  const format = preferred.isM3U8 || /\\.m3u8(?:$|\\?)/i.test(preferred.url) ? "hls" : "mp4";
  return { available: true, format, stream_url: preferred.url, title: selected.title || `Episode ${episodeNumber}`,
    season: 1, episode: episodeNumber, audio, source: "Consumet · Gogoanime", engine: "DOOM",
    subtitles: [], notice: "Stream resolved through the configured Consumet instance." };
}
