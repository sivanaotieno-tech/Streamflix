import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog } from "@/app/data/catalog";
import type { CatalogTitle } from "@/app/data/catalog";
import { CatalogPosterImage } from "@/components/catalog-poster-image";
import { OfficialBanner } from "@/components/official-banner";
import { TitleDetailPlayer } from "@/components/title-detail-player";
import { TitleCastSection } from "@/components/title-cast-section";
import { getImdbMetadata } from "@/lib/imdb-metadata";

type Props = { params: Promise<{ id: string }> };

export default async function TvShowPage({ params }: Props) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  const requestedImdbId = /^tt/i.test(decoded) ? decoded : /^imdb-/i.test(decoded) ? decoded.slice(5) : "";
  const catalogItem = catalog.find((entry) =>
    (entry.id === decoded || (requestedImdbId && entry.imdbId?.toLowerCase() === requestedImdbId.toLowerCase())) &&
    ["tv", "anime", "documentary", "kids", "reality"].includes(entry.type)
  );
  const imdbId = requestedImdbId || catalogItem?.imdbId || "";
  const metadata = /^tt\d{5,12}$/i.test(imdbId) ? await getImdbMetadata(imdbId, "tv") : null;
  const item: CatalogTitle | undefined = catalogItem ?? (/^tt\d{5,12}$/i.test(imdbId) ? {
    id: imdbId,
    title: metadata?.name || metadata?.title || "IMDb series " + imdbId,
    overview: metadata?.description || "Series details could not be loaded. Playback and episode availability depend on the configured provider.",
    year: metadata?.year || "",
    rating: Number(metadata?.imdbRating) || 0,
    type: "tv",
    genres: Array.isArray(metadata?.genre) ? metadata.genre : [],
    country: [],
    source: metadata ? "IMDb metadata" : "IMDb ID",
    poster: metadata?.poster || null,
    imdbId,
  } : undefined);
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
  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-10">
        <Link href="/" className="text-sm text-zinc-400 hover:text-white">← Back to Streamivio</Link>
        <OfficialBanner
          title={item.title}
          year={item.year}
          type={item.type}
          imdbId={item.imdbId}
          id={item.id}
          className="mt-6 aspect-[16/7] w-full rounded-xl bg-zinc-950"
        />
        <section className="mt-8 grid gap-8 md:grid-cols-[280px_1fr]">
          <CatalogPosterImage
            title={item.title}
            year={item.year}
            type={item.type}
            imdbId={item.imdbId}
            poster={item.poster}
            className="relative aspect-[2/3] overflow-hidden rounded-xl bg-zinc-900"
          />
          <div className="flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-400">Streamivio · Series</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-6xl">{item.title}</h1>
            <p className="mt-4 text-sm text-zinc-400">{[item.year, item.genres.join(" · "), item.rating > 0 ? "IMDb " + item.rating.toFixed(1) : ""].filter(Boolean).join("  •  ")}</p>
            {item.overview && <p className="mt-6 max-w-2xl leading-7 text-zinc-300">{item.overview}</p>}
            <TitleDetailPlayer id={item.id} title={item.title} kind="tv" imdbId={item.imdbId} mediaType={item.type} ageRating={item.ageRating} seasons={seasons} />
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
