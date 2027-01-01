import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, type CatalogTitle } from "@/app/data/catalog";
import { CatalogPosterImage } from "@/components/catalog-poster-image";
import { OfficialBanner } from "@/components/official-banner";
import { TitleDetailPlayer } from "@/components/title-detail-player";
import { TitleCastSection } from "@/components/title-cast-section";
import { getImdbMetadata } from "@/lib/imdb-metadata";
import { fetchConsumetAnimeInfo } from "@/lib/consumet";

type Props = { params: Promise<{ id: string }> };
const API_BASE = (process.env.STREAMIVIO_API_URL || process.env.NEXT_PUBLIC_STREAMIVIO_API_URL || "https://streamivio-oxem0ygwl-sivanaotieno-techs-projects.vercel.app").replace(/\/+$/, "");

async function getOpenMovie(id: string): Promise<CatalogTitle | undefined> {
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(id)) return undefined;
  try {
    const isWikidata = /^Q\d+$/.test(id);
    const endpoint = isWikidata ? "/open/title/" : "/open/playback/";
    const response = await fetch(new URL(endpoint + encodeURIComponent(id), API_BASE), {
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) return undefined;
    const data = await response.json();
    if (isWikidata) {
      if (!data?.title) return undefined;
      return {
        id, title: data.title, overview: data.overview || "", year: String(data.year || ""),
        rating: 0, type: "movie", genres: Array.isArray(data.genres) ? data.genres : [],
        source: data.provider || "Wikidata", poster: data.poster_url || null,
        imdbId: data.imdb_id || undefined,
      };
    }
    if (!data?.available || !data?.title) return undefined;
    return {
      id, title: data.title, overview: data.notice || "Public-domain title. Playback is checked against the item's licence before streaming.",
      year: "", rating: 0, type: "movie", genres: [], source: "Internet Archive · Public Domain",
      poster: null,
    };
  } catch {
    return undefined;
  }
}

export default async function MoviePage({ params }: Props) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  const imdbId = decoded.startsWith("tt") ? decoded : decoded.startsWith("imdb-") ? decoded.slice(5) : "";
  const consumetAnime = decoded.startsWith("consumet-anilist-")
    ? await fetchConsumetAnimeInfo(decoded.slice("consumet-anilist-".length))
    : null;
  const catalogItem = catalog.find((entry) =>
    (entry.id === decoded || (imdbId && entry.imdbId === imdbId)) && entry.type === "movie"
  );
  const metadata = !catalogItem && /^tt\d{5,12}$/i.test(imdbId) ? await getImdbMetadata(imdbId, "movie") : null;
  const openItem = !catalogItem && !metadata ? await getOpenMovie(decoded) : undefined;
  const item: CatalogTitle | undefined = catalogItem ?? (consumetAnime ? {
    id: decoded, title: consumetAnime.title,
    overview: consumetAnime.description || "Anime metadata supplied by Consumet.",
    year: consumetAnime.releaseDate || "", rating: 0, type: "anime",
    genres: consumetAnime.genres || [], country: [], source: "Consumet · AniList metadata",
    poster: consumetAnime.image || null,
  } : metadata ? {
    id: imdbId, title: metadata.name || metadata.title || "IMDb movie " + imdbId,
    overview: metadata.description || "Movie details are available; playback depends on a configured authorised source.",
    year: metadata.year || "", rating: Number(metadata.imdbRating) || 0, type: "movie",
    genres: Array.isArray(metadata.genre) ? metadata.genre : [], country: [],
    source: "IMDb metadata", poster: metadata.poster || null, imdbId,
  } : openItem);
  if (!item) notFound();

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-10">
        <Link href="/" className="text-sm text-zinc-400 hover:text-white">← Back to Streamivio</Link>
        <OfficialBanner title={item.title} year={item.year} type="movie" imdbId={item.imdbId} id={item.id} className="mt-6 aspect-[16/7] w-full rounded-xl bg-zinc-950" />
        <section className="mt-8 grid gap-8 md:grid-cols-[280px_1fr]">
          <CatalogPosterImage title={item.title} year={item.year} type={item.type} imdbId={item.imdbId} poster={item.poster} className="relative aspect-[2/3] overflow-hidden rounded-xl bg-zinc-900" />
          <div className="flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-400">Streamivio · Movie</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-6xl">{item.title}</h1>
            <p className="mt-4 text-sm text-zinc-400">{[item.year, item.genres.join(" · "), item.rating > 0 ? "IMDb " + item.rating.toFixed(1) : ""].filter(Boolean).join("  •  ")}</p>
            {item.overview && <p className="mt-6 max-w-2xl leading-7 text-zinc-300">{item.overview}</p>}
            <TitleDetailPlayer id={item.id} title={item.title} kind={item.type === "anime" || item.type === "tv" ? "tv" : "movie"} imdbId={item.imdbId} mediaType={item.type} ageRating={item.ageRating} />
            <TitleCastSection id={item.id} title={item.title} year={item.year} type={item.type} imdbId={item.imdbId} />
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/" className="rounded-lg bg-white px-5 py-3 text-sm font-semibold text-black">Explore catalogue</Link>
              {item.imdbId && <a href={"https://www.imdb.com/title/" + item.imdbId + "/"} target="_blank" rel="noreferrer" className="rounded-lg border border-zinc-700 px-5 py-3 text-sm font-semibold">IMDb details ↗</a>}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
