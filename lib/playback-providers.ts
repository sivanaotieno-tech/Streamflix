export type PlaybackProviderId = "bingeapi" | "vixsrc" | "vidsrc" | "embedo";

export type PlaybackProvider = {
  id: PlaybackProviderId;
  name: string;
  url: string;
};

type ProviderOptions = {
  imdbId?: string;
  tmdbId?: string;
  animeId?: string;
  kind: "movie" | "tv";
  isAnime?: boolean;
  season?: number | null;
  episode?: number | null;
  audio?: "sub" | "dub" | null;
};

const providerHosts: Record<PlaybackProviderId, string> = {
  bingeapi: "bingeapi.st",
  vixsrc: "vixsrc.to",
  vidsrc: "vidsrc.sh",
  embedo: "embedo.cc",
};

const isTmdbId = (value: string | undefined): value is string =>
  Boolean(value && /^\d{1,12}$/.test(value));

const isImdbId = (value: string | undefined): value is string =>
  Boolean(value && /^tt\d{5,12}$/i.test(value));

const isAnimeId = (value: string | undefined): value is string =>
  Boolean(value && /^[a-zA-Z0-9_-]{1,64}$/.test(value));

export function isTrustedPlaybackProviderUrl(
  providerId: string,
  value: string,
): value is string {
  if (!(providerId in providerHosts)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && !url.username
      && !url.password
      && url.hostname === providerHosts[providerId as PlaybackProviderId];
  } catch {
    return false;
  }
}

export function buildPlaybackProviders(options: ProviderOptions): PlaybackProvider[] {
  const { imdbId, tmdbId, animeId, kind, isAnime = false, season, episode, audio } = options;
  const providerId = isTmdbId(tmdbId) ? tmdbId : isImdbId(imdbId) ? imdbId : "";
  if (!providerId && !(isAnime && isAnimeId(animeId))) return [];

  const episodic = kind === "tv" && Number.isSafeInteger(season) && Number.isSafeInteger(episode)
    && Number(season) > 0 && Number(episode) > 0;
  if (kind === "tv" && !episodic) return [];

  const encodedId = encodeURIComponent(providerId);
  const providers: PlaybackProvider[] = [];
  const episodePath = episodic ? `/${season}/${episode}` : "";
  if (providerId) providers.push({
    id: "bingeapi",
    name: "BingeAPI",
    url: `https://bingeapi.st/embed/${kind === "tv" ? "tv" : "movie"}/${encodedId}${episodePath}`,
  });

  const varkaiId = isAnime
    ? (isAnimeId(animeId) ? animeId : isTmdbId(tmdbId) ? tmdbId : "")
    : isTmdbId(tmdbId) ? tmdbId : "";
  if (varkaiId) {
    const path = isAnime
      ? `/embed/anime/${encodeURIComponent(varkaiId)}/${episode || 1}?audio=${audio || "sub"}&server=odin`
      : kind === "tv"
        ? `/embed/tv/${encodeURIComponent(varkaiId)}${episodePath}`
        : `/embed/movie/${encodeURIComponent(varkaiId)}`;
    providers.push({ id: "varkai", name: "Varkai", url: `https://varkai.st${path}` });
  }

  if (providerId) providers.push({
    id: "vixsrc",
    name: "VixSRC",
    url: `https://vixsrc.to/${kind === "tv" ? `tv/${encodedId}/${season}/${episode}` : `movie/${encodedId}`}`,
  });
  if (providerId) providers.push({
    id: "vidsrc",
    name: "VidSrc",
    url: `https://vidsrc.sh/embed/${kind === "tv" ? "tv" : "movie"}/${encodedId}${episodePath}`,
  });
  if (isTmdbId(tmdbId)) {
    const embedoPath = kind === "tv"
      ? `/embed/tv/${encodeURIComponent(tmdbId)}/${season}/${episode}?brand=Streamivio`
      : `/embed/movie/${encodeURIComponent(tmdbId)}?brand=Streamivio`;
    providers.push({ id: "embedo", name: "Emb​​edo", url: `https://embedo.cc${embedoPath}` });
  }
  return providers;
}
