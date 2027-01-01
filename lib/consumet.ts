import { META } from "@consumet/extensions";

/**
 * Consumet metadata adapter.
 *
 * This adapter deliberately uses the Anilist metadata provider only. Stream
 * extraction providers are not treated as rights verification or playback
 * authorization. Actual playback remains in /api/playback and requires an
 * owned, licensed, or public-domain media record.
 */
type ConsumetTitle = {
  id: string;
  title: string;
  image?: string;
  releaseDate?: string;
  episodes?: number;
  description?: string;
  genres?: string[];
  status?: string;
  format?: string;
  malId?: number | string | null;
};

const anilist = new META.Anilist();

function clean(value: unknown, max = 500): string {
  return String(value ?? "").replace(/\\s+/g, " ").trim().slice(0, max);
}

function titleOf(value: any): string {
  return clean(value?.english || value?.romaji || value?.native || value?.title || value?.name || "Untitled anime", 300);
}

function mapAnime(item: any): ConsumetTitle | null {
  const id = clean(item?.id || item?.malId, 100);
  if (!id) return null;
  const title = titleOf(item?.title ? item : { title: item?.title });
  return {
    id,
    title,
    image: clean(item?.image || item?.cover || item?.coverImage?.large, 2000) || undefined,
    releaseDate: clean(item?.releaseDate || item?.seasonYear || item?.year, 30) || undefined,
    episodes: Number.isFinite(Number(item?.episodes)) ? Number(item.episodes) : undefined,
    description: clean(item?.description, 4000) || undefined,
    genres: Array.isArray(item?.genres) ? item.genres.map((genre: unknown) => clean(genre, 60)).filter(Boolean) : [],
    status: clean(item?.status, 60) || undefined,
    format: clean(item?.format, 60) || undefined,
    malId: item?.malId ?? null,
  };
}

export async function searchConsumetAnime(query: string): Promise<ConsumetTitle[]> {
  const term = clean(query, 100);
  if (term.length < 2) return [];
  try {
    const response: any = await anilist.search(term);
    const rows = Array.isArray(response?.results) ? response.results : [];
    return rows.map(mapAnime).filter((item: ConsumetTitle | null): item is ConsumetTitle => Boolean(item));
  } catch (error) {
    console.error("[Consumet] AniList metadata search failed:", error);
    return [];
  }
}

export async function fetchConsumetAnimeInfo(id: string) {
  const mediaId = clean(id, 100);
  if (!/^\\d+$/.test(mediaId)) return null;
  try {
    const info: any = await anilist.fetchMediaInfo(mediaId);
    const mapped = mapAnime(info);
    if (!mapped) return null;
    const episodes = Array.isArray(info?.episodes) ? info.episodes : [];
    return {
      ...mapped,
      episodes: episodes.map((entry: any, index: number) => ({
        episode: Number(entry?.number || index + 1),
        title: clean(entry?.title || entry?.description || `Episode ${index + 1}`, 300),
      })).filter((entry: any) => Number.isInteger(entry.episode) && entry.episode > 0),
    };
  } catch (error) {
    console.error("[Consumet] AniList metadata lookup failed:", error);
    return null;
  }
}
