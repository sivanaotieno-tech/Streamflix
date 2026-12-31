"use client";

import { FormEvent, useEffect, useState } from "react";

type Anime = {
  id: number;
  title: string;
  nativeTitle: string | null;
  description: string;
  cover: string | null;
  banner: string | null;
  year: number | null;
  episodes: number | null;
  score: number | null;
  status: string | null;
  format: string | null;
  genres: string[];
  url: string | null;
};

export default function AnimePage() {
  const [items, setItems] = useState<Anime[]>([]);
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(search: string, pageNumber: number) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(pageNumber), limit: "24" });
      if (search) params.set("q", search);
      const response = await fetch("/api/anilist?" + params.toString(), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AniList catalogue unavailable.");
      setItems(Array.isArray(data.results) ? data.results : []);
      setHasNextPage(Boolean(data.hasNextPage));
      setPage(pageNumber);
      setActiveQuery(search);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "AniList catalogue unavailable.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load("", 1); }, []);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void load(query.trim(), 1);
  }

  return (
    <main className="min-h-screen bg-[#080a16] px-4 pb-16 pt-8 text-white md:px-10">
      <div className="mx-auto max-w-[1500px]">
        <a href="/" className="text-sm text-white/60 transition hover:text-white">← Streamivio</a>
        <header className="mt-6">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-violet-300">Explore Streamivio</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">Anime</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/60">Discover popular anime and search the live AniList catalogue.</p>
        </header>

        <form onSubmit={submitSearch} className="mt-7 flex max-w-2xl gap-2">
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search anime titles…" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/[.05] px-4 py-3 text-sm outline-none placeholder:text-white/35 focus:border-violet-400" />
          <button type="submit" disabled={loading || query.trim().length === 1} className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold transition hover:bg-violet-500 disabled:opacity-50">Search</button>
          {activeQuery && <button type="button" onClick={() => { setQuery(""); void load("", 1); }} className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold hover:bg-white/10">Clear</button>}
        </form>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{activeQuery ? "Search results" : "Popular anime"}</h2>
          <span className="text-xs text-white/40">Metadata by AniList · Page {page}</span>
        </div>

        {loading ? <p role="status" className="py-16 text-sm text-white/55">Loading AniList catalogue…</p>
          : error ? <div role="alert" className="my-8 rounded-xl border border-amber-300/20 bg-amber-300/5 p-5 text-sm text-amber-200">{error}<button type="button" onClick={() => void load(activeQuery, page)} className="ml-3 underline underline-offset-4">Retry</button></div>
          : items.length === 0 ? <p className="py-16 text-sm text-white/55">No anime matched that search.</p>
          : <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
              {items.map(item => (
                <article key={item.id} className="group min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#111322] transition hover:-translate-y-1 hover:border-violet-300/40">
                  <a href={item.url || "https://anilist.co"} target="_blank" rel="noopener noreferrer" className="block">
                    <div className="aspect-[2/3] overflow-hidden bg-black">
                      {item.cover ? <img src={item.cover} alt={item.title + " cover"} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="grid h-full place-items-center text-xs text-white/30">No cover</div>}
                    </div>
                    <div className="p-3">
                      <h3 className="line-clamp-2 min-h-10 text-sm font-bold">{item.title}</h3>
                      <p className="mt-1 text-[11px] text-white/45">{item.year || "Year unknown"}{item.episodes ? " · " + item.episodes + " eps" : ""}</p>
                      <p className="mt-2 text-[11px] text-violet-200/75">{item.score ? "★ " + item.score.toFixed(1) + "/10" : item.status || "Anime"}</p>
                      <p className="mt-2 line-clamp-2 text-[10px] leading-4 text-white/40">{item.genres.slice(0, 3).join(" · ")}</p>
                    </div>
                  </a>
                </article>
              ))}
            </div>}

        {!loading && !error && items.length > 0 && <div className="mt-8 flex justify-center gap-3">
          <button type="button" disabled={page <= 1 || loading} onClick={() => void load(activeQuery, page - 1)} className="rounded-lg border border-white/15 px-5 py-3 text-sm font-semibold disabled:opacity-35">Previous</button>
          <button type="button" disabled={!hasNextPage || loading} onClick={() => void load(activeQuery, page + 1)} className="rounded-lg bg-violet-600 px-5 py-3 text-sm font-bold disabled:opacity-35">Next page</button>
        </div>}

        <p className="mt-10 text-center text-xs text-white/35">Anime metadata and title links are provided by AniList. Playback availability depends on separately supported sources.</p>
      </div>
    </main>
  );
}
