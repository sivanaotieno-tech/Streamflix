import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, type CatalogTitle } from "@/app/data/catalog";
import { CatalogPosterImage } from "@/components/catalog-poster-image";
import { OfficialBanner } from "@/components/official-banner";
import { TitleDetailPlayer } from "@/components/title-detail-player";
import { TitleCastSection } from "@/components/title-cast-section";
import { getImdbMetadata } from "@/lib/imdb-metadata";

type Props = { params: Promise<{ id: string }> };
const API_BASE = (process.env.STREAMIVIO_API_URL || process.env.NEXT_PUBLIC_STREAMIVIO_API_URL || "https://streamivio-oxem0ygwl-sivanaotieno-techs-projects.vercel.app").replace(/\/+$/, "");

async function getAniListTitle(id: number) {
  try {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        query: "query ($id: Int) { Media(id: $id, type: ANIME) { id idMal format episodes seasonYear averageScore status genres title { romaji english native } coverImage { large } description(asHtml: false) } }",
        variables: { id },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) return null;
    const payload = await response.json();
    return payload?.data?.Media || null;
  } catch {
    return null;
  }
}

async function getOpenSeries(id: string): Promise<CatalogTitle | undefined> {
  if (!/^Q\d+$/.test(id)) return undefined;
  try {
    const response = await fetch(new URL("/open/title/" + encodeURIComponent(id), API_BASE), {
      cache: "no-store", signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) return undefined;
    const data = await response.json();
    if (!data?.title) return undefined;
    return {
      id, title: data.title, overview: data.overview || "", year: String(data.year || ""),
      rating: 0, type: data.type === "anime" ? "anime" : "tv",
      genres: Array.isArray(data.genres) ? data.genres : [],
      source: data.provider || "Wikidata", poster: data.poster_url || null,
      imdbId: data.imdb_id || undefined,
    };
  } catch {
    return undefined;
  }
}

export default async function TvShowPage({ params }: Props) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  const requestedImdbId = /^tt/i.test(decoded) ? decoded : /^imdb-/i.test(decoded) ? decoded.slice(5) : "";
  const anilistId = decoded.match(/^anilist-(\d+)$/)?.[1] || "";
  const catalogItem = catalog.find((entry) =>
    (entry.id === decoded || (requestedImdbId && entry.imdbId?.toLowerCase() === requestedImdbId.toLowerCase())) &&
    ["tv", "anime", "documentary", "kids", "reality"].includes(entry.type)
  );
  const imdbId = requestedImdbId || catalogItem?.imdbId || "";
  const [metadata, animeData, openItem] = await Promise.all([
    !catalogItem && /^tt\d{5,12}$/i.test(imdbId) ? getImdbMetadata(imdbId, "tv") : Promise.resolve(null),
    !catalogItem && anilistId ? getAniListTitle(Number(anilistId)) : Promise.resolve(null),
    !catalogItem && !imdbId && !anilistId ? getOpenSeries(decoded) : Promise.resolve(undefined),
  ]);
  const animeItem: CatalogTitle | undefined = animeData ? {
    id: decoded,
    title: animeData.title?.english || animeData.title?.romaji || animeData.title?.native || "Anime",
    overview: animeData.description || "",
    year: animeData.seasonYear ? String(animeData.seasonYear) : "",
    rating: Number(animeData.averageScore || 0) / 10,
    type: "anime",
    genres: Array.isArray(animeData.genres) ? animeData.genres : [],
    source: "AniList",
    poster: animeData.coverImage?.large || null,
  } : undefined;
  const item: CatalogTitle | undefined = catalogItem ?? (metadata ? {
    id: imdbId,
    title: metadata.name || metadata.title || "IMDb series " + imdbId,
    overview: metadata.description || "Series details could not be loaded. Playback depends on the configured provider.",
    year: metadata.year || "",
    rating: Number(metadata.imdbRating) || 0,
    type: "tv",
    genres: Array.isArray(metadata.genre) ? metadata.genre : [],
    country: [],
    source: "IMDb metadata",
    poster: metadata.poster || null,
    imdbId,
  } : animeItem ?? openItem);
  if (!item) notFound();

  const seasons = Array.from(
    (metadata?.videos || []).reduce((bySeason, video) => {
      const episodes = bySeason.get(video.season) || new Map<number, string>();
      episodes.set(video.episode, video.title);
      bySeason.set(video.season, episodes);
      return bySeason;
    }, new Map<number, Map<number, string>>()),
    ([season, episodes]) => ({
      season,
      episodes: Array.from(episodes, ([episode, title]) => ({ episode, title }))
        .sort((a, b) => a.episode - b.episode),
    }),
  ).sort((a, b) => a.season - b.season);
  if (!seasons.length && animeData?.episodes) {
    seasons.push({
      season: 1,
      episodes: Array.from({ length: Math.min(Number(animeData.episodes), 200) }, (_, index) => ({
        episode: index + 1, title: "Episode " + (index + 1),
      })),
    });
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-10">
        <Link href="/" className="text-sm text-zinc-400 hover:text-white">← Back to Streamivio</Link>
        <OfficialBanner title={item.title} year={item.year} type={item.type} imdbId={item.imdbId} id={item.id} className="mt-6 aspect-[16/7] w-full rounded-xl bg-zinc-950" />
        <section className="mt-8 grid gap-8 md:grid-cols-[280px_1fr]">
          <CatalogPosterImage title={item.title} year={item.year} type={item.type} imdbId={item.imdbId} poster={item.poster} className="relative aspect-[2/3] overflow-hidden rounded-xl bg-zinc-900" />
          <div className="flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-400">Streamivio · {item.type === "anime" ? "Anime" : "Series"}</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-6xl">{item.title}</h1>
            <p className="mt-4 text-sm text-zinc-400">{[item.year, item.genres.join(" · "), item.rating > 0 ? (item.type === "anime" ? "AniList " : "IMDb ") + item.rating.toFixed(1) : ""].filter(Boolean).join("  •  ")}</p>
            {item.overview && <p className="mt-6 max-w-2xl leading-7 text-zinc-300">{item.overview}</p>}
            <TitleDetailPlayer id={item.id} title={item.title} kind="tv" imdbId={item.imdbId} mediaType={item.type} ageRating={item.ageRating} seasons={seasons} />
            <TitleCastSection id={item.id} title={item.title} year={item.year} type={item.type} imdbId={item.imdbId} />
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/" className="rounded-lg bg-white px-5 py-3 text-sm font-semibold text-black">Explore catalogue</Link>
              {item.imdbId && <a href={"https://www.imdb.com/title/" + item.imdbId + "/"} target="_blank" rel="noreferrer" className="rounded-lg border border-zinc-700 px-5 py-3 text-sm font-semibold">IMDb details ↗</a>}
              {animeData?.idMal && <a href={"https://myanimelist.net/anime/" + animeData.idMal} target="_blank" rel="noreferrer" className="rounded-lg border border-zinc-700 px-5 py-3 text-sm font-semibold">MyAnimeList ↗</a>}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
