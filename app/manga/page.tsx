"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, ExternalLink, GitBranch, Search, Sparkles, ChevronLeft, ChevronRight, Upload, X } from "lucide-react";

type RemoteManga = {
  title?: string;
  slug?: string;
  cover?: string;
  synopsis?: string;
  genres?: string[];
  langs?: string[];
  chapters?: number;
  volumes?: number;
  rating?: number;
  chapter?: number;
  sourceUrl?: string;
};
type ApiResponse = { data?: RemoteManga[]; count?: number; detail?: string };

type MangaDexTitle = { id: string; title: Record<string, string>; altTitles: Record<string, string>[]; coverUrl?: string | null; status?: string | null; year?: number | null; contentRating?: string | null; tags?: string[] };
type MangaDexChapter = { id: string; chapter: string | null; title: string; volume: string | null; pages: number; language: string | null; externalUrl?: string | null; groups: { id: string; name: string }[] };
type MangaDexPages = { baseUrl: string; chapter: { hash: string; data: string[]; dataSaver: string[] } };


const featuredTitles = [
  { title: "One Piece", year: "1997", description: "The Straw Hat crew sail in search of the world's greatest treasure.", href: "https://mangaplus.shueisha.co.jp/" },
  { title: "Jujutsu Kaisen", year: "2018", description: "A student enters the dangerous world of curses and sorcerers.", href: "https://mangaplus.shueisha.co.jp/" },
  { title: "Chainsaw Man", year: "2018", description: "Denji's life changes after he bonds with the chainsaw devil, Pochita.", href: "https://mangaplus.shueisha.co.jp/" },
  { title: "Demon Slayer", year: "2016", description: "Tanjiro fights demons while searching for a way to save his sister.", href: "https://www.viz.com/demon-slayer-kimetsu-no-yaiba" },
  { title: "Spy x Family", year: "2019", description: "A spy, an assassin and a telepath build a family full of secrets.", href: "https://mangaplus.shueisha.co.jp/" },
  { title: "Sakamoto Days", year: "2020", description: "A retired hitman protects his peaceful family and shop.", href: "https://mangaplus.shueisha.co.jp/" },
  { title: "Kaiju No. 8", year: "2020", description: "A cleanup worker gains the power to become the monsters he once fought.", href: "https://mangaplus.shueisha.co.jp/" },
  { title: "Blue Lock", year: "2018", description: "Strikers compete to become Japan's ultimate forward.", href: "https://kmanga.kodansha.com/" },
  { title: "Frieren: Beyond Journey's End", year: "2020", description: "An elven mage reflects on friendship and the passage of time.", href: "https://www.viz.com/frieren-beyond-journeys-end" },
  { title: "Berserk", year: "1989", description: "A dark fantasy epic following Guts. Mature themes.", href: "https://www.darkhorse.com/" },
  { title: "Vagabond", year: "1998", description: "A historical samurai epic inspired by Miyamoto Musashi.", href: "https://www.viz.com/vagabond" },
  { title: "My Hero Academia", year: "2014", description: "A powerless boy pursues his dream of becoming a hero.", href: "https://www.viz.com/my-hero-academia" },
];

const sources = [
  ["anime-and-manga/lists", "Open title lists and ID mappings.", "https://github.com/anime-and-manga/lists"],
  ["opentomedb/opentome", "Volume metadata; review its non-commercial licence before commercial use.", "https://github.com/opentomedb/opentome"],
  ["kuiti/manga-source-index", "Source definitions and metadata, not chapter rights.", "https://github.com/kuiti/manga-source-index"],
  ["sekiseigumi/metachan-api", "Open-source anime and manga metadata API.", "https://github.com/sekiseigumi/metachan-api"],
  ["stabldev/mangareader-api", "Featured, trending, search and manga metadata from its MangaReader.to scraper.", "https://github.com/stabldev/mangareader-api"],
];

export default function MangaPage() {
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<RemoteManga[]>([]);
  const [mode, setMode] = useState<"trending" | "featured" | "search">("trending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [readerPages, setReaderPages] = useState<string[]>([]);
  const [readerPage, setReaderPage] = useState(0);
  const [readerOpen, setReaderOpen] = useState(false);
  const [mdResults, setMdResults] = useState<MangaDexTitle[]>([]);
  const [mdLoading, setMdLoading] = useState(false);
  const [mdError, setMdError] = useState("");
  const [selectedManga, setSelectedManga] = useState<MangaDexTitle | null>(null);
  const [mdChapters, setMdChapters] = useState<MangaDexChapter[]>([]);
  const [mdPages, setMdPages] = useState<string[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<MangaDexChapter | null>(null);
  const [mdReading, setMdReading] = useState(false);

  useEffect(() => () => readerPages.forEach(url => URL.revokeObjectURL(url)), [readerPages]);
  function loadLocalPages(files: FileList | null) {
    if (!files) return;
    readerPages.forEach(url => URL.revokeObjectURL(url));
    const images = Array.from(files).filter(file => file.type.startsWith("image/")).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
    const urls = images.map(file => URL.createObjectURL(file));
    setReaderPages(urls); setReaderPage(0); setReaderOpen(urls.length>0);
  }

  async function searchMangaDex() {
    const title = query.trim();
    if (!title) { setMdError("Enter a manga title to search MangaDex."); return; }
    setMdLoading(true); setMdError(""); setMdResults([]); setSelectedManga(null);
    setMdChapters([]); setMdPages([]); setSelectedChapter(null); setMdReading(false);
    try {
      const response = await fetch("/api/mangadex/live?action=search&title=" + encodeURIComponent(title), { cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail || "MangaDex search failed.");
      setMdResults(json.data || []);
      if (!json.data?.length) setMdError("No MangaDex matches found. Try an alternate or English title.");
    } catch (err) {
      setMdError(err instanceof Error ? err.message : "MangaDex could not be reached.");
    } finally { setMdLoading(false); }
  }

  async function chooseManga(manga: MangaDexTitle) {
    setSelectedManga(manga); setMdChapters([]); setMdPages([]); setSelectedChapter(null); setMdReading(false);
    setMdLoading(true); setMdError("");
    try {
      const response = await fetch("/api/mangadex/live?action=chapters&mangaId=" + encodeURIComponent(manga.id) + "&language=en", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail || "Chapter list could not be loaded.");
      setMdChapters(json.data || []);
      if (!json.data?.length) setMdError("No English chapters are listed for this title on MangaDex.");
    } catch (err) {
      setMdError(err instanceof Error ? err.message : "Chapter list could not be loaded.");
    } finally { setMdLoading(false); }
  }

  async function openMangaDexChapter(chapter: MangaDexChapter) {
    setSelectedChapter(chapter); setMdPages([]); setMdReading(false); setMdLoading(true); setMdError("");
    try {
      const response = await fetch("/api/mangadex/live?action=pages&chapterId=" + encodeURIComponent(chapter.id), { cache: "no-store" });
      const json: MangaDexPages & { detail?: string } = await response.json();
      if (!response.ok) throw new Error(json.detail || "Chapter pages could not be loaded.");
      const standardPages = json.chapter?.data || [];
      const dataSaverPages = json.chapter?.dataSaver || [];
      const filenames = standardPages.length ? standardPages : dataSaverPages;
      const qualityPath = standardPages.length ? "data" : "data-saver";
      if (!json.baseUrl || !json.chapter?.hash || !filenames.length) throw new Error("This chapter has no readable page images.");
      setMdPages(filenames.map(file => json.baseUrl + "/" + qualityPath + "/" + json.chapter.hash + "/" + encodeURIComponent(file)));
      setMdReading(true);
    } catch (err) {
      setMdError(err instanceof Error ? err.message : "Chapter pages could not be loaded.");
    } finally { setMdLoading(false); }
  }

  async function load(type: "trending" | "featured" | "search", search = "") {
    setLoading(true);
    setError("");
    try {
      const url = "/api/manga?limit=60" + (search ? "&q=" + encodeURIComponent(search) : "");
      const response = await fetch(url);
      if (!response.ok) throw new Error("Catalogue API request failed");
      const json: ApiResponse = await response.json();
      setRemote(json.data || []);
      setMode(type);
    } catch {
      setRemote([]);
      setError("Live manga catalogue could not be reached.");
      setMode(type);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load("trending"); }, []);

  const local = useMemo(() => featuredTitles.filter(item => item.title.toLowerCase().includes(query.toLowerCase())), [query]);

  return <main className="min-h-screen bg-[#090b10] px-5 pb-20 pt-8 text-white md:px-12">
    <div className="mx-auto max-w-7xl">
      <a href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"><ArrowLeft size={16}/> Back to Streamivio</a>
      <a href="/manga/jojo" className="mb-6 block rounded-2xl border border-purple-300/20 bg-purple-950/20 p-5 hover:border-purple-300/50"><p className="text-xs font-bold uppercase tracking-widest text-purple-300">Manga · Season collection</p><h2 className="mt-2 text-2xl font-black">JoJo’s Bizarre Adventure</h2><p className="mt-2 text-sm text-zinc-400">Browse the existing manga parts as seasons, with chapter catalogue links.</p><span className="mt-3 inline-flex rounded-full bg-purple-300 px-4 py-2 text-sm font-bold text-black">Browse seasons →</span></a>
      <a href="/manga/ban-kaisen" className="mb-10 block overflow-hidden rounded-3xl border border-rose-300/25 bg-gradient-to-r from-rose-950/80 via-zinc-950 to-black p-6 md:p-10 hover:border-rose-300/50">
        <p className="text-xs font-bold uppercase tracking-[.3em] text-rose-300">Streamivio Original · Manga</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-4xl font-black tracking-tight md:text-6xl">BAN KAISEN</h2><p className="mt-2 text-zinc-300">Volume 1 · Whispers from The Heart · Chapter 1: The White Van</p><p className="mt-2 text-xs text-zinc-500">Original manga manuscript and reader page · Illustrations in production</p></div><span className="rounded-full bg-rose-300 px-5 py-3 text-sm font-bold text-black">Open reader →</span></div>
      </a>
      <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
        <div><div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[.28em] text-purple-300"><BookOpen size={15}/> Streamivio Manga</div><h1 className="text-4xl font-black tracking-tight md:text-6xl">Read beyond the screen.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Browse MyAnimeList manga metadata, covers, descriptions, genres and ratings. Reading availability depends on a compatible, authorised chapter source.</p></div>
        <label className="flex w-full max-w-sm items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-3"><Search size={16} className="text-zinc-500"/><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&query.trim()) void load("search",query.trim());}} placeholder="Search the library..." className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-600"/><button onClick={()=>query.trim()?void load("search",query.trim()):void load("trending")} className="text-xs font-semibold text-purple-300">Search</button></label>
      </div>

      <section className="mb-12 rounded-3xl border border-purple-400/20 bg-gradient-to-br from-purple-950/40 to-zinc-950 p-6 md:p-9">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[.25em] text-purple-300"><Sparkles size={15}/> Streamivio Original · In development</div>
        <h2 className="mb-3 text-3xl font-black md:text-5xl">BAN KAISEN</h2>
        <p className="max-w-3xl text-sm leading-7 text-zinc-300">An original manga project. Volume 1 is <strong>Whispers from The Heart</strong>; Chapter 1 is <strong>The White Van</strong>. The complete saga roadmap is being developed, with Divine Arc excluded from canon.</p>
        <div className="mt-5 flex flex-wrap gap-3"><a href="/manga/ban-kaisen" className="rounded-full bg-purple-400 px-5 py-3 text-sm font-bold text-black hover:bg-purple-300">Open BAN KAISEN reader</a><a href="/manga/ban-kaisen#arc-guide" className="rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-zinc-200 hover:bg-white/10">Explore the arc guide</a></div>
        <p className="mt-4 text-xs leading-5 text-zinc-500">The reader UI and roadmap are not a claim that all chapters or illustrations have been completed. Each chapter becomes published only after its manuscript, artwork and lettering are finished.</p>
      </section>

      <section className="mb-14">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Manga discovery</h2><p className="mt-1 text-xs text-zinc-500">MyAnimeList catalogue and artwork via Jikan</p></div><div className="flex gap-2"><button onClick={()=>void load("trending")} className={"rounded-full px-4 py-2 text-xs font-semibold "+(mode==="trending"?"bg-purple-300 text-black":"border border-white/10 text-zinc-300")}>Trending</button><button onClick={()=>void load("featured")} className={"rounded-full px-4 py-2 text-xs font-semibold "+(mode==="featured"?"bg-purple-300 text-black":"border border-white/10 text-zinc-300")}>Featured</button></div></div>
        {loading&&<p className="py-8 text-sm text-zinc-400">Loading manga catalogue…</p>}
        {error&&<p className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm text-amber-100">{error} </p>}
        {!loading&&remote.length>0&&<div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{remote.map((item,i)=><article key={item.slug||item.title||i} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[.035]"><div className="aspect-[3/4] bg-zinc-900">{item.cover?<img src={item.cover} alt={item.title||"Manga cover"} loading="lazy" className="h-full w-full object-cover"/>:<div className="flex h-full items-center justify-center p-4 text-center text-sm text-zinc-500">Cover unavailable</div>}</div><div className="p-4"><h3 className="font-bold">{item.title||"Untitled manga"}</h3><p className="mt-1 text-xs text-zinc-500">{item.chapters!==undefined?item.chapters+" chapters":item.chapter!==undefined?"Latest chapter "+item.chapter:""}{item.volumes!==undefined?" · "+item.volumes+" volumes":""}</p><p className="mt-2 line-clamp-3 text-xs leading-5 text-zinc-400">{item.synopsis||(Array.isArray(item.genres)?item.genres.join(" · "):"")||"Manga catalogue entry"}</p>{Array.isArray(item.genres)&&item.genres.length>0&&<p className="mt-2 line-clamp-2 text-[10px] text-purple-300">{item.genres.join(" · ")}</p>}<a href={item.sourceUrl||"https://myanimelist.net/manga/"+item.slug} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-full border border-white/15 px-3 py-2 text-xs hover:bg-white/10">MAL details <ExternalLink size={12}/></a></div></article>)}</div>}
        {!loading&&mode==="search"&&remote.length===0&&<p className="mb-6 text-sm text-zinc-500">No results returned for that search.</p>}
      </section>

      <section className="mb-14 rounded-3xl border border-emerald-300/20 bg-emerald-950/10 p-6 md:p-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[.25em] text-emerald-300">Live chapter source</p><h2 className="mt-2 text-2xl font-black">Read with MangaDex</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Search MangaDex, choose a title, load its English chapter list and read available pages here in Streamivio.</p></div>
          <button onClick={searchMangaDex} disabled={mdLoading || !query.trim()} className="rounded-full bg-emerald-300 px-5 py-3 text-sm font-bold text-black disabled:opacity-40">{mdLoading ? "Loading…" : "Search MangaDex"}</button>
        </div>
        {mdError && <p className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-100">{mdError}</p>}
        {mdResults.length > 0 && <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{mdResults.map(manga => <button key={manga.id} onClick={() => void chooseManga(manga)} className={"flex gap-3 rounded-2xl border p-3 text-left transition "+(selectedManga?.id===manga.id?"border-emerald-300/60 bg-emerald-300/10":"border-white/10 bg-white/[.03] hover:bg-white/[.07]")}>
          <div className="h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-900">{manga.coverUrl?<img src={manga.coverUrl} alt="" loading="lazy" className="h-full w-full object-cover"/>:<div className="flex h-full items-center justify-center text-[10px] text-zinc-500">No cover</div>}</div>
          <span className="min-w-0"><strong className="line-clamp-3 text-sm">{manga.title?.en || Object.values(manga.title || {})[0] || "Untitled manga"}</strong><span className="mt-2 block text-xs text-zinc-500">{manga.year || "Year unknown"} · {manga.status || "Status unknown"}</span><span className="mt-2 block text-[10px] text-emerald-300">Choose title →</span></span>
        </button>)}</div>}
        {selectedManga && <div className="mb-6 rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">{selectedManga.title?.en || Object.values(selectedManga.title || {})[0]}</h3><p className="mt-1 text-xs text-zinc-500">English chapter list · {mdChapters.length} loaded</p></div><span className="text-xs text-emerald-300">MangaDex</span></div>
          {mdChapters.length>0 && <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">{mdChapters.map((chapter,index)=>chapter.externalUrl?<a key={chapter.id} href={chapter.externalUrl} target="_blank" rel="noreferrer" className="rounded-xl border border-white/10 px-3 py-3 text-left text-xs hover:bg-white/5"><span className="font-semibold">Chapter {chapter.chapter || "—"}{chapter.title?" · "+chapter.title:""}</span><span className="mt-1 block text-zinc-500">External chapter link · {chapter.groups?.map(group=>group.name).join(", ")||"Publisher source"}</span></a>:<button key={chapter.id} onClick={()=>void openMangaDexChapter(chapter)} className={"rounded-xl border px-3 py-3 text-left text-xs "+(selectedChapter?.id===chapter.id?"border-emerald-300 bg-emerald-300/10":"border-white/10 hover:bg-white/5")}><span className="font-semibold">Chapter {chapter.chapter || "—"}{chapter.title?" · "+chapter.title:""}</span><span className="mt-1 block text-zinc-500">Volume {chapter.volume || "—"} · {chapter.pages} pages{chapter.groups?.length?" · "+chapter.groups.map(group=>group.name).join(", "):""}</span></button>)}</div>}
        </div>}
        {mdReading && mdPages.length>0 && <div className="mb-5 overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><p className="font-bold">{selectedManga?.title?.en || "Manga"} · Chapter {selectedChapter?.chapter || "—"}</p><p className="mt-1 text-xs text-zinc-500">Page-by-page image reader · {mdPages.length} pages</p></div><button onClick={()=>setMdReading(false)} className="rounded-full border border-white/15 px-3 py-2 text-xs">Close reader</button></div>
          <div className="mx-auto max-w-3xl space-y-2">{mdPages.map((src,index)=><img key={src} src={src} alt={"Page "+(index+1)} loading="lazy" className="mx-auto block h-auto w-full bg-zinc-900"/>)}</div>
          <p className="mt-4 text-center text-xs text-zinc-500">Pages served by MangaDex@Home. Please support the credited scanlation group.</p>
        </div>}
        <p className="text-[11px] leading-5 text-zinc-500">Source: MangaDex API and MangaDex@Home. Scanlation groups are credited on each chapter selection. Streamivio does not claim ownership of these works. MangaDex’s acceptable-use terms restrict advertising and paid services; obtain written permission before enabling this on a monetised service.</p>
      </section>

      <section className="mb-14"><div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-bold">Publisher destinations</h2><span className="text-xs text-zinc-500">{local.length} titles</span></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{local.map(item=><article key={item.title} className="rounded-2xl border border-white/10 bg-white/[.035] p-5"><p className="text-[10px] font-bold uppercase tracking-widest text-purple-300">Manga · {item.year}</p><h3 className="mt-2 text-lg font-bold">{item.title}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-zinc-400">{item.description}</p><a href={item.href} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 text-xs font-semibold hover:bg-white/10">Official reading destination <ExternalLink size={12}/></a></article>)}</div></section>

      <section><div className="mb-5 flex items-center gap-2"><GitBranch size={18}/><h2 className="text-xl font-bold">Open-source data sources</h2></div><div className="grid gap-3 md:grid-cols-2">{sources.map(([name,note,href])=><a key={name} href={href} target="_blank" rel="noreferrer" className="rounded-xl border border-white/10 bg-white/[.03] p-4 hover:bg-white/[.06]"><div className="flex items-center justify-between gap-3 text-sm font-semibold">{name}<ExternalLink size={14}/></div><p className="mt-2 text-xs leading-5 text-zinc-500">{note}</p></a>)}</div><p className="mt-4 text-xs leading-5 text-zinc-500">External scraper-based manga catalogues are not connected. Streamivio links readers to publisher destinations and does not host or redistribute manga chapters.</p></section>
    </div>
  </main>;
}
