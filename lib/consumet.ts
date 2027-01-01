import { META } from "@consumet/extensions";

/**
 * Consumet's AniList meta adapter. This supplies catalogue and episode
 * metadata; it is not a licence authority for third-party stream hosts.
 */
type ConsumetEpisode = {
  id: string;
  episode: number;
  title: string;
  image?: string;
  description?: string;
};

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
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function titleOf(value: any): string {
  const title = value?.title;
  if (title && typeof title === "object") {
    return clean(title.english || title.userPreferred || title.romaji || title.native, 300) || "Untitled anime";
  }
  return clean(value?.english || value?.romaji || value?.native || title || value?.name, 300) || "Untitled anime";
}

function mapAnime(item: any): ConsumetTitle | null {
  const id = clean(item?.id || item?.malId, 100);
  if (!id) return null;
  return {
    id,
    title: titleOf(item),
    image: clean(item?.image || item?.cover || item?.coverImage?.large, 2000) || undefined,
    releaseDate: clean(item?.releaseDate || item?.releasedDate || item?.seasonYear || item?.year, 30) || undefined,
    episodes: Number.isFinite(Number(item?.totalEpisodes ?? item?.episodes)) ? Number(item?.totalEpisodes ?? item?.episodes) : undefined,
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
    console.error("[Consumet] AniList search failed:", error);
    return [];
  }
}

export async function fetchConsumetAnimeInfo(id: string, dub = false) {
  const mediaId = clean(id, 100);
  if (!/^\d+$/.test(mediaId)) return null;
  try {
    // Consumet META.Anilist exposes fetchAnimeInfo (not fetchMediaInfo).
    const info: any = await anilist.fetchAnimeInfo(mediaId, dub);
    const mapped = mapAnime(info);
    if (!mapped) return null;
    const episodes: ConsumetEpisode[] = (Array.isArray(info?.episodes) ? info.episodes : [])
      .map((entry: any, index: number) => ({
        id: clean(entry?.id, 300),
        episode: Number(entry?.number || index + 1),
        title: clean(entry?.title || entry?.description || `Episode ${index + 1}`, 300),
        image: clean(entry?.image, 2000) || undefined,
        description: clean(entry?.description, 2000) || undefined,
      }))
      .filter((entry: ConsumetEpisode) => Boolean(entry.id) && Number.isInteger(entry.episode) && entry.episode > 0);
    return { ...mapped, episodes };
  } catch (error) {
    console.error("[Consumet] AniList anime info failed:", error);
    return null;
  }
}
