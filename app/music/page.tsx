"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Music2, ExternalLink, Play, Youtube } from "lucide-react";

type YouTubeResult = {
  id: string;
  title: string;
  channel: string;
  image: string;
  youtubeUrl: string;
  embedUrl: string;
};

export default function MusicPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<YouTubeResult[]>([]);
  const [selected, setSelected] = useState<YouTubeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setError("Enter at least two characters."); return; }
    setLoading(true);
    setError("");
    setSearched(true);
    try {
      const response = await fetch("/api/music/search?q=" + encodeURIComponent(query.trim()), { cache: "no-store" });
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) throw new Error("Music search returned a webpage instead of JSON. Check that the latest Streamivio deployment is live.");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "YouTube search failed.");
      const items = Array.isArray(data.results) ? data.results as YouTubeResult[] : [];
      setResults(items);
      setSelected(items[0] || null);
      if (!items.length) setError("No embeddable videos found. Try another search.");
    } catch (e) {
      setResults([]);
      setSelected(null);
      setError(e instanceof Error ? e.message : "Music search failed.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="min-h-screen bg-[#07090d] px-4 pb-16 text-white sm:px-8">
    <header className="mx-auto flex max-w-7xl items-center justify-between py-6">
      <Link href="/" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-300 hover:bg-white/10"><ArrowLeft className="h-4 w-4"/> Streamivio</Link>
      <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-red-400"><Youtube className="h-5 w-5"/> YouTube <ExternalLink className="h-3.5 w-3.5"/></a>
    </header>
    <section className="mx-auto max-w-7xl">
      <div className="mb-8 rounded-3xl border border-red-400/20 bg-gradient-to-br from-[#351212] via-[#1a1012] to-[#090b10] p-7 sm:p-10">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-[.2em] text-red-400"><Music2 className="h-4 w-4"/> Streamivio Music</div>
        <h1 className="max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">Your music. Playing right here.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-300 sm:text-base">Search YouTube music videos and listen inside Streamivio with the official embedded player. Playback and availability are controlled by YouTube and each video owner.</p>
        <form onSubmit={search} className="mt-7 flex max-w-2xl gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/15 bg-black/30 px-4"><Search className="h-5 w-5 shrink-0 text-zinc-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search songs, artists, soundtracks..." className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" aria-label="Search YouTube music"/></label>
          <button disabled={loading} className="rounded-xl bg-red-500 px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{loading ? "Searching…" : "Search"}</button>
        </form>
        {error && <p role="status" className="mt-4 text-sm text-amber-300">{error}</p>}
      </div>

      {selected && <section className="mb-8 overflow-hidden rounded-2xl border border-white/10 bg-white/[.035] p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-red-400"><Play className="h-4 w-4"/> Now playing</div>
        <h2 className="mb-1 text-lg font-bold">{selected.title}</h2>
        <p className="mb-4 text-sm text-zinc-400">{selected.channel}</p>
        <div className="aspect-video overflow-hidden rounded-xl bg-black">
          <iframe key={selected.id} title={"YouTube player: " + selected.title} src={selected.embedUrl} className="h-full w-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>
        </div>
        <a href={selected.youtubeUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-400">Open on YouTube <ExternalLink className="h-4 w-4"/></a>
      </section>}

      {searched && !loading && results.length === 0 && !error && <p className="rounded-xl border border-white/10 p-6 text-sm text-zinc-400">No results found. Try another search.</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {results.map(item=><button key={item.id} onClick={()=>setSelected(item)} className={"group min-w-0 overflow-hidden rounded-2xl border text-left transition "+(selected?.id===item.id?"border-red-400/60 bg-red-400/10":"border-white/10 bg-white/[.035] hover:border-white/25 hover:bg-white/[.07]")}>
          <div className="relative aspect-video overflow-hidden bg-black">{item.image && <img src={item.image} alt="" className="h-full w-full object-cover"/>}<span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-500 text-white shadow-lg"><Play className="h-4 w-4 fill-current"/></span></div>
          <div className="p-4"><div className="line-clamp-2 text-sm font-bold">{item.title}</div><div className="mt-2 truncate text-xs text-zinc-500">{item.channel}</div></div>
        </button>)}
      </div>
      <footer className="mt-12 border-t border-white/10 pt-5 text-xs leading-5 text-zinc-500">Streamivio embeds YouTube videos using YouTube's official player. It does not download, extract or convert YouTube audio to MP3. Use YouTube's own offline features where available, or download audio files you own or are licensed to distribute.</footer>
    </section>
  </main>;
}
