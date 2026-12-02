"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CatalogPosterImage } from "@/components/catalog-poster-image";

type Title = {
  id?: string | number;
  title?: string;
  name?: string;
  poster?: string | null;
  image?: string | null;
  primaryImage?: string | null;
  posterUrl?: string | null;
  poster_url?: string | null;
  year?: string | number;
  releaseYear?: string | number;
  overview?: string;
  imdbId?: string;
  imdb_id?: string;
  imdbID?: string;
  type?: string;
  media_type?: string;
  rating?: number;
};

const seriesTypes = new Set([
  "tv",
  "tvshow",
  "tv show",
  "tvseries",
  "series",
  "anime",
  "documentary",
  "documentaries",
  "kids",
  "reality",
]);

export default function CatalogPage({ heading, scope }: { heading: string; scope: string }) {
  const [items, setItems] = useState<Title[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const popularQuery = heading === "Movies"
      ? "popular"
      : heading === "TV Shows"
        ? "popular tv"
        : heading === "Anime"
          ? "anime"
          : "popular";

    fetch("/api/search?q=" + encodeURIComponent(popularQuery) + "&scope=" + scope + "&limit=60", {
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(typeof data.error === "string" ? data.error : "Catalogue service unavailable.");
        }
        return data;
      })
      .then((data) => {
        setItems(Array.isArray(data.results) ? data.results : []);
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        console.error("Streamivio catalogue could not be loaded", cause);
        setError("Catalogue service unavailable. Please try again later.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });

    return () => controller.abort();
  }, [heading, scope]);

  const filtered = items.filter((item) =>
    String(item.title || item.name || "").toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <main className="min-h-screen px-4 pb-16 pt-8 text-white md:px-12">
      <div className="mx-auto max-w-[1500px]">
        <Link href="/" className="text-sm text-zinc-400 transition hover:text-white">← Streamivio</Link>
        <header className="mt-5">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-purple-300">Explore Streamivio</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{heading}</h1>
          <p className="mt-2 text-sm text-zinc-400">Find your next favorite from the Streamivio catalogue.</p>
        </header>

        <label className="mt-6 block max-w-xl">
          <span className="sr-only">Search {heading}</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={"Search " + heading + "…"}
            className="w-full rounded-xl border border-white/15 bg-white/[.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-purple-400"
          />
        </label>

        {busy
          ? <p role="status" className="py-12 text-sm text-zinc-400">Loading catalogue…</p>
          : error
            ? <p role="alert" className="py-12 text-sm text-amber-300">{error}</p>
            : filtered.length > 0
              ? <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
                  {filtered.map((item, index) => {
                    const title = String(item.title || item.name || "Untitled");
                    const type = String(item.type || item.media_type || (scope === "movies" ? "movie" : scope));
                    const year = String(item.year || item.releaseYear || "");
                    const imdbId = String(item.imdbId || item.imdb_id || item.imdbID || "");
                    const itemId = String(item.id || "");
                    const detailId = imdbId || itemId;
                    const isSeries = seriesTypes.has(type.toLowerCase());
                    const image = item.poster || item.poster_url || item.image || item.primaryImage || item.posterUrl || null;
                    const href = detailId
                      ? (isSeries ? "/tv-show/" : "/movie/") + encodeURIComponent(detailId)
                      : "https://www.imdb.com/find/?q=" + encodeURIComponent(title);

                    return (
                      <Link
                        key={item.id || imdbId || title + index}
                        href={href}
                        className="group min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[.035] transition hover:-translate-y-1 hover:border-purple-300/50 hover:bg-white/[.06]"
                      >
                        <div className="aspect-[2/3] bg-zinc-950">
                          <CatalogPosterImage
                            title={title}
                            year={year}
                            type={type}
                            imdbId={imdbId}
                            poster={image}
                            className="h-full w-full"
                            imageClassName="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="p-3">
                          <p className="line-clamp-2 min-h-10 text-sm font-bold">{title}</p>
                          <p className="mt-1 text-xs text-zinc-500">
                            {year}{item.rating ? " · ★ " + item.rating.toFixed(1) : ""}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              : <p className="py-12 text-sm text-zinc-400">
                  {query ? "No titles match your search." : "No titles are available right now."}
                </p>}
      </div>
    </main>
  );
}
