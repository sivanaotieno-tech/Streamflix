"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Search, RefreshCw, ExternalLink, Sparkles } from "lucide-react";

type Anime = {
  id: number;
  title: string;
  titleRomaji?: string | null;
  titleNative?: string | null;
  overview?: string;
  poster?: string | null;
  banner?: string | null;
  year?: number | null;
  format?: string | null;
  status?: string | null;
  episodes?: number | null;
  rating?: number | null;
  genres?: string[];
  url?: string | null;
};

type ApiResponse = { results?: Anime[]; error?: string; source?: string };

export default function AniListCatalog() {
  const [items, setItems] = useState<Anime[]>([]);
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (search: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ limit: "48" });
      if (search) params.set("q", search);
      const response = await fetch("/api/anilist?" + params.toString(), { cache: "no-store" });
      const data: ApiResponse = await response.json();
      if (!response.ok) throw new Error(data.error || "AniList catalogue could not be loaded.");
      setItems(Array.isArray(data.results) ? data.results : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "AniList catalogue could not be loaded.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(""); }, [load]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = query.trim();
    setSubmittedQuery(next);
    void load(next);
  }

  return (
    <main className="min-h-screen px-4 pb-16 pt-8 text-white md:px-12">
      <div className="mx-auto max-w-[1500px]">
        <Link href="/" className="text-sm text-zinc-400 transition hover:text-white">← Streamivio</Link>
        <header className="mt-5">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-purple-300">
            <Sparkles size={14} /> AniList discovery
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Anime</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            Discover trending anime, search titles and explore accurate artwork and details powered by AniList.
          </p>
        </header>

        <form onSubmit={submit} className="mt-6 flex max-w-2xl gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search anime</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search anime titles…"
              className="w-full rounded-xl border border-white/15 bg-white/[.04] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-purple-400"
            />
          </label>
          <button type="submit" className="rounded-xl bg-purple-300 px-5 py-3 text-sm font-bold text-black transition hover:bg-purple-200">Search</button>
          <button type="button" onClick={() => { setQuery(""); setSubmittedQuery(""); void load(""); }} aria-label="Refresh trending anime" className="rounded-xl border border-white/15 px-3 text-zinc-300 transition hover:bg-white/10">
            <RefreshCw size={17} />
          </button>
        </form>

        <div className="mt-7 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{submittedQuery ? "Search results" : "Trending anime"}</h2>
          <span className="text-xs text-zinc-500">{items.length} titles · AniList</span>
        </div>

        {loading ? (
          <div role="status" className="grid grid-cols-2 gap-3 pt-5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
            {Array.from({ length: 14 }).map((_, index) => <div key={index} className="aspect-[2/3] animate-pulse rounded-xl bg-white/[.06]" />)}
          </div>
        ) : error ? (
          <div role="alert" className="mt-6 rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-5 text-sm text-amber-200">
            {error}
            <button type="button" onClick={() => void load(submittedQuery)} className="ml-3 underline">Try again</button>
          </div>
        ) : items.length ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
            {items.map((anime) => (
              <a key={anime.id} href={anime.url || "https://anilist.co/anime/" + anime.id} target="_blank" rel="noopener noreferrer" className="group min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[.035] transition hover:-translate-y-1 hover:border-purple-300/50 hover:bg-white/[.06]">
                <div className="relative aspect-[2/3] overflow-hidden bg-zinc-950">
                  {anime.poster ? <img src={anime.poster} alt={anime.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center p-3 text-center text-sm text-zinc-500">{anime.title}</div>}
                  {anime.rating ? <span className="absolute right-2 top-2 rounded-md bg-black/75 px-2 py-1 text-[10px] font-bold text-amber-200">★ {anime.rating.toFixed(1)}</span> : null}
                </div>
                <div className="p-3">
                  <p className="line-clamp-2 min-h-10 text-sm font-bold">{anime.title}</p>
                  <p className="mt-1 text-xs text-zinc-500">{anime.year || "Year unknown"}{anime.format ? " · " + anime.format.replace(/_/g, " ") : ""}</p>
                  {anime.episodes ? <p className="mt-1 text-[10px] text-zinc-600">{anime.episodes} episodes</p> : null}
                </div>
              </a>
            ))}
          </div>
        ) : (
          <p className="py-12 text-sm text-zinc-400">{submittedQuery ? "No anime matched that search." : "No anime titles are available right now."}</p>
        )}

        <p className="mt-10 text-[11px] text-zinc-600">
          Anime metadata and catalogue artwork are provided by AniList. Opening a title takes you to its AniList information page; streaming availability depends on separately configured playback providers.
        </p>
      </div>
    </main>
  );
}
