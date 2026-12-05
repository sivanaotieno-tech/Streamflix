"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Music2, ExternalLink, Play } from "lucide-react";

type SpotifyResult = { id: string; type: "track" | "album" | "artist" | "playlist"; name: string; artists: string[]; image: string; spotifyUrl: string; embedUrl: string; source?: string };

export default function MusicPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SpotifyResult[]>([]);
  const [selected, setSelected] = useState<SpotifyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setError("Enter at least two characters."); return; }
    setLoading(true); setError(""); setSearched(true);
    try {
      const encoded = encodeURIComponent(query.trim());
      const [apiAttempt, scraperAttempt] = await Promise.allSettled([
        fetch("/api/music/search?q=" + encoded, { cache: "no-store" }).then(async response => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Spotify API search failed.");
          return Array.isArray(data.results) ? data.results.map((item: SpotifyResult) => ({ ...item, source: "api" })) : [];
        }),
        fetch("/music-scrape?q=" + encoded, { cache: "no-store" }).then(async response => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Spotify scraper search failed.");
          return Array.isArray(data.results) ? data.results as SpotifyResult[] : [];
        })
      ]);
      const apiResults = apiAttempt.status === "fulfilled" ? apiAttempt.value : [];
      const scrapedResults = scraperAttempt.status === "fulfilled" ? scraperAttempt.value : [];
      const merged = [...apiResults, ...scrapedResults];
      const unique = merged.filter((item, index, all) =>
        item.id && all.findIndex(other => other.id === item.id && other.type === item.type) === index
      );
      setResults(unique);
      if (!unique.length && apiAttempt.status === "rejected" && scraperAttempt.status === "rejected") {
        throw new Error("Spotify search sources are temporarily unavailable. Please try again.");
      }
      setSelected(null);
    } catch (e) { setResults([]); setError(e instanceof Error ? e.message : "Spotify search failed."); }
    finally { setLoading(false); }
  }

  return <main className="min-h-screen bg-[#07090d] px-4 pb-16 text-white sm:px-8">
    <header className="mx-auto flex max-w-7xl items-center justify-between py-6">
      <Link href="/" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-300 hover:bg-white/10"><ArrowLeft className="h-4 w-4"/> Streamivio</Link>
      <a href="https://open.spotify.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-[#1ed760]"><span aria-hidden="true">●</span> Spotify <ExternalLink className="h-3.5 w-3.5"/></a>
    </header>
    <section className="mx-auto max-w-7xl">
      <div className="mb-8 rounded-3xl border border-[#1ed760]/20 bg-gradient-to-br from-[#12351f] via-[#101a18] to-[#090b10] p-7 sm:p-10">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-[.2em] text-[#1ed760]"><Music2 className="h-4 w-4"/> Streamivio Music</div>
        <h1 className="max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">Find your next soundtrack.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-300 sm:text-base">Discover tracks, albums, artists and playlists using Spotify search and public-page metadata together. Play supported content in the embedded Spotify player.</p>
        <form onSubmit={search} className="mt-7 flex max-w-2xl gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/15 bg-black/30 px-4"><Search className="h-5 w-5 shrink-0 text-zinc-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search songs, artists, albums..." className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" aria-label="Search Spotify"/></label>
          <button disabled={loading} className="rounded-xl bg-[#1ed760] px-5 py-3 text-sm font-bold text-black disabled:opacity-60">{loading ? "Searching…" : "Search"}</button>
        </form>
        {error && <p role="alert" className="mt-4 text-sm text-amber-300">{error}</p>}
      </div>
      {selected?.embedUrl && <section className="mb-8 grid gap-5 rounded-2xl border border-white/10 bg-white/[.035] p-4 md:grid-cols-[180px_1fr]">
        {selected.image && <img src={selected.image} alt={selected.name+" cover"} className="aspect-square w-full rounded-xl object-contain bg-black"/>}
        <div className="min-w-0"><div className="text-xs font-bold uppercase tracking-widest text-[#1ed760]">Now selected · {selected.type}</div><h2 className="mt-2 text-xl font-bold">{selected.name}</h2><p className="mt-1 text-sm text-zinc-400">{selected.artists.join(", ")}</p><iframe title={"Spotify player for "+selected.name} src={selected.embedUrl} width="100%" height="152" className="mt-4 rounded-xl border-0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"/><a href={selected.spotifyUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#1ed760]">Open in Spotify <ExternalLink className="h-4 w-4"/></a></div>
      </section>}
      {searched && results.length === 0 && !loading && !error && <p className="rounded-xl border border-white/10 p-6 text-sm text-zinc-400">No Spotify results found. Try another search.</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {results.map(item=><button key={item.type+":"+item.id} onClick={()=>setSelected(item)} className={"group min-w-0 rounded-2xl border p-3 text-left transition "+(selected?.id===item.id?"border-[#1ed760]/60 bg-[#1ed760]/10":"border-white/10 bg-white/[.035] hover:border-white/25 hover:bg-white/[.07]")}>
          <div className="relative mb-3 aspect-square overflow-hidden rounded-xl bg-black">{item.image ? <img src={item.image} alt={item.name+" artwork"} className="h-full w-full object-contain"/> : <div className="flex h-full items-center justify-center text-zinc-600"><Music2 className="h-10 w-10"/></div>}<span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#1ed760] text-black opacity-0 shadow-lg transition group-hover:opacity-100"><Play className="h-4 w-4 fill-current"/></span></div>
          <div className="truncate text-sm font-bold">{item.name}</div><div className="mt-1 text-xs capitalize text-zinc-500">{item.type} {item.artists.length ? "· "+item.artists.join(", ") : ""}</div>
        </button>)}
      </div>
      <footer className="mt-12 border-t border-white/10 pt-5 text-xs leading-5 text-zinc-500">Music metadata and artwork are provided by Spotify and link back to Spotify. Playback is delivered by Spotify's official embedded player. Streamivio does not download or host Spotify audio.</footer>
    </section>
  </main>;
}
