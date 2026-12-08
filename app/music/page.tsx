"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Music2, ExternalLink, Play, SkipBack, SkipForward, Pause, Monitor } from "lucide-react";

type SpotifyResult = {
  id: string;
  type: "track" | "album" | "artist" | "playlist";
  name: string;
  artists: string[];
  image: string;
  spotifyUrl: string;
  embedUrl: string;
  previewUrl?: string;
  externalUrl?: string;
};

const LOCAL_CONTROLLER = "http://127.0.0.1:8765";

export default function MusicPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SpotifyResult[]>([]);
  const [selected, setSelected] = useState<SpotifyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [controllerMessage, setControllerMessage] = useState("Windows controls are optional. Start the Streamivio Music Controller on your PC to use them.");

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setError("Enter at least two characters."); return; }
    setLoading(true); setError(""); setSearched(true);
    try {
      const response = await fetch("/api/music/search?q=" + encodeURIComponent(query.trim()), { cache: "no-store" });
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) throw new Error("Music search returned a webpage instead of data. The API route is unavailable; refresh Streamivio and try again.");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Music search failed.");
      const items = Array.isArray(data.results) ? data.results as SpotifyResult[] : [];
      setResults(items);
      setSelected(null);
      if (!items.length) setError("No results found. Try another search.");
    } catch (e) {
      setResults([]);
      setError(e instanceof Error ? e.message : "Music search failed.");
    } finally { setLoading(false); }
  }

  async function control(command: "play_pause" | "next" | "previous") {
    try {
      const response = await fetch(LOCAL_CONTROLLER + "/control", {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Controller did not accept the command.");
      setControllerMessage("Sent " + command.replace("_", "/") + " to your Windows media player.");
    } catch {
      setControllerMessage("Controller not detected. On your Windows PC, run music-controller/start-controller.bat and allow the local connection.");
    }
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
        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-300 sm:text-base">Search Spotify's public catalogue, explore tracks and albums, then listen in Spotify's embedded player. You can also control Spotify or another active media player on your Windows PC.</p>
        <form onSubmit={search} className="mt-7 flex max-w-2xl gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/15 bg-black/30 px-4"><Search className="h-5 w-5 shrink-0 text-zinc-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search songs, artists, albums..." className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" aria-label="Search music"/></label>
          <button disabled={loading} className="rounded-xl bg-[#1ed760] px-5 py-3 text-sm font-bold text-black disabled:opacity-60">{loading ? "Searching…" : "Search"}</button>
        </form>
        {error && <p role="status" className="mt-4 text-sm text-amber-300">{error}</p>}
      </div>

      <section className="mb-8 rounded-2xl border border-white/10 bg-white/[.035] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-auto flex items-center gap-2"><Monitor className="h-5 w-5 text-[#1ed760]"/><h2 className="font-bold">Windows media controls</h2></div>
          <button onClick={()=>control("previous")} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/10" aria-label="Previous track"><SkipBack className="h-4 w-4"/> Previous</button>
          <button onClick={()=>control("play_pause")} className="inline-flex items-center gap-2 rounded-lg bg-[#1ed760] px-3 py-2 text-sm font-bold text-black hover:bg-[#35e875]"><Pause className="h-4 w-4"/> Play / Pause</button>
          <button onClick={()=>control("next")} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/10" aria-label="Next track">Next <SkipForward className="h-4 w-4"/></button>
        </div>
        <p aria-live="polite" className="mt-3 text-xs leading-5 text-zinc-400">{controllerMessage}</p>
      </section>

      {selected && (selected.embedUrl || selected.previewUrl) && <section className="mb-8 grid gap-5 rounded-2xl border border-white/10 bg-white/[.035] p-4 md:grid-cols-[180px_1fr]">
        {selected.image && <img src={selected.image} alt={selected.name+" cover"} className="aspect-square w-full rounded-xl object-contain bg-black"/>}
        <div className="min-w-0"><div className="text-xs font-bold uppercase tracking-widest text-[#1ed760]">Now selected · {selected.type}</div><h2 className="mt-2 text-xl font-bold">{selected.name}</h2><p className="mt-1 text-sm text-zinc-400">{selected.artists.join(", ")}</p>{selected.embedUrl ? <iframe title={"Spotify player for "+selected.name} src={selected.embedUrl} width="100%" height="152" className="mt-4 rounded-xl border-0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"/> : selected.previewUrl ? <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-4"><p className="mb-2 text-xs text-zinc-400">30-second preview</p><audio controls preload="none" src={selected.previewUrl} className="w-full"/><p className="mt-2 text-xs text-zinc-500">Full track availability depends on the linked music service.</p></div> : null}<a href={selected.externalUrl || selected.spotifyUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#1ed760]">Open track <ExternalLink className="h-4 w-4"/></a></div>
      </section>}

      {searched && results.length === 0 && !loading && !error && <p className="rounded-xl border border-white/10 p-6 text-sm text-zinc-400">No results found. Try another search.</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {results.map(item=><button key={item.type+":"+item.id} onClick={()=>setSelected(item)} className={"group min-w-0 rounded-2xl border p-3 text-left transition "+(selected?.id===item.id?"border-[#1ed760]/60 bg-[#1ed760]/10":"border-white/10 bg-white/[.035] hover:border-white/25 hover:bg-white/[.07]")}>
          <div className="relative mb-3 aspect-square overflow-hidden rounded-xl bg-black">{item.image ? <img src={item.image} alt={item.name+" artwork"} className="h-full w-full object-contain"/> : <div className="flex h-full items-center justify-center text-zinc-600"><Music2 className="h-10 w-10"/></div>}<span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#1ed760] text-black opacity-0 shadow-lg transition group-hover:opacity-100"><Play className="h-4 w-4 fill-current"/></span></div>
          <div className="truncate text-sm font-bold">{item.name}</div><div className="mt-1 text-xs capitalize text-zinc-500">{item.type} {item.artists.length ? "· "+item.artists.join(", ") : ""}</div>
        </button>)}
      </div>
      <footer className="mt-12 border-t border-white/10 pt-5 text-xs leading-5 text-zinc-500">Music discovery uses unofficial public Spotify catalogue metadata. Spotify embeds provide full playback when available; Apple catalogue results provide playable previews and a link to the full track. Windows controls send standard media-key commands to the active Windows media session. Streamivio does not host, download or extract full Spotify audio.</footer>
    </section>
  </main>;
}
