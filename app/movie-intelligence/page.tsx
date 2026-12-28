"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Globe2, LoaderCircle, RefreshCw, TrendingUp } from "lucide-react";

type Movie = {
  id: string; title: string; year: string; poster: string | null;
  rank?: number; releaseDate?: string; countriesTrending?: string[];
  globalScore?: number; source: string;
};
type Payload = {
  ok: boolean; generatedAt: string; refreshIntervalHours: number;
  sources: Record<string, string>;
  coverage: { countriesChecked: number; countriesWithSignals: number; regionalSignals: number };
  trending: Movie[]; upcoming: Movie[]; notices: string[];
};

const dateLabel = (value?: string) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value + "T00:00:00Z")) : "Date TBA";

export default function MovieIntelligencePage() {
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"trending" | "upcoming">("trending");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/movie-intelligence", { cache: "no-store" });
      if (!response.ok) throw new Error("Discovery service returned " + response.status);
      const result = await response.json() as Payload;
      setData(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load movie discovery.");
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  const items = useMemo(() => tab === "trending" ? data?.trending ?? [] : data?.upcoming ?? [], [data, tab]);

  return (
    <main style={{ minHeight: "100vh", background: "#09090b", color: "#fafafa", padding: "clamp(20px,4vw,56px)", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 1320, margin: "0 auto" }}>
        <Link href="/" style={{ color: "#a1a1aa", display: "inline-flex", gap: 8, alignItems: "center", textDecoration: "none", marginBottom: 34 }}><ArrowLeft size={17}/> Back to Streamivio</Link>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <div style={{ color: "#ef4444", fontSize: 12, letterSpacing: 3, fontWeight: 800 }}>STREAMIVIO INTELLIGENCE</div>
            <h1 style={{ fontSize: "clamp(34px,6vw,64px)", letterSpacing: -2, margin: "12px 0" }}>Movie Discovery</h1>
            <p style={{ color: "#a1a1aa", maxWidth: 680, lineHeight: 1.6 }}>An always-refreshing view of worldwide movie momentum and upcoming cinema releases.</p>
          </div>
          <button onClick={() => void load()} disabled={loading} style={{ background: "#e11d48", color: "white", border: 0, borderRadius: 999, padding: "12px 18px", display: "inline-flex", alignItems: "center", gap: 9, cursor: "pointer" }}>{loading ? <LoaderCircle size={17} className="animate-spin"/> : <RefreshCw size={17}/>} Refresh</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12, margin: "30px 0" }}>
          <Stat icon={<Globe2 size={18}/>} label="Regional coverage" value={data ? data.coverage.countriesChecked + " countries" : "—"}/>
          <Stat icon={<TrendingUp size={18}/>} label="Global trend signals" value={data ? String(data.coverage.regionalSignals) : "—"}/>
          <Stat icon={<CalendarDays size={18}/>} label="Upcoming releases" value={data ? String(data.upcoming.length) : "—"}/>
        </div>

        <div style={{ display: "flex", gap: 8, borderBottom: "1px solid #27272a", marginBottom: 22 }}>
          <Tab active={tab === "trending"} onClick={() => setTab("trending")}><TrendingUp size={16}/> Trending Worldwide</Tab>
          <Tab active={tab === "upcoming"} onClick={() => setTab("upcoming")}><CalendarDays size={16}/> Coming Soon</Tab>
        </div>

        {loading && !data ? <div style={{ padding: 60, textAlign: "center", color: "#a1a1aa" }}><LoaderCircle className="animate-spin" style={{ margin: "0 auto 12px" }}/>Discovering movies…</div> : null}
        {error ? <div role="alert" style={{ padding: 18, background: "#3f1118", borderRadius: 12, color: "#fecdd3" }}>{error}</div> : null}
        {!loading && data && items.length === 0 ? <div style={{ padding: 26, border: "1px solid #27272a", borderRadius: 14, color: "#a1a1aa" }}>The upstream discovery source did not return results this time. Try again later; no invented titles have been added.</div> : null}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(175px,1fr))", gap: 18 }}>
          {items.map((movie, index) => <article key={movie.id} style={{ minWidth: 0 }}>
            <div style={{ aspectRatio: "2 / 3", borderRadius: 12, overflow: "hidden", background: "#18181b", position: "relative" }}>
              {movie.poster ? <img src={movie.poster} alt={movie.title + " poster"} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }}/> : <div style={{ height: "100%", display: "grid", placeItems: "center", color: "#71717a", padding: 14, textAlign: "center" }}>{movie.title}</div>}
              {tab === "trending" ? <span style={{ position: "absolute", top: 9, left: 9, background: "#e11d48", padding: "6px 9px", borderRadius: 7, fontWeight: 800 }}>#{movie.rank ?? index + 1}</span> : null}
            </div>
            <h3 style={{ fontSize: 15, lineHeight: 1.35, margin: "10px 0 4px" }}>{movie.title}</h3>
            <div style={{ color: "#a1a1aa", fontSize: 12 }}>{tab === "upcoming" ? dateLabel(movie.releaseDate) : (movie.year || "Release year unavailable")}</div>
            {tab === "trending" && movie.countriesTrending?.length ? <div style={{ color: "#71717a", fontSize: 11, marginTop: 6 }}>Search interest: {movie.countriesTrending.slice(0, 4).join(", ")}{movie.countriesTrending.length > 4 ? " +" + (movie.countriesTrending.length - 4) : ""}</div> : null}
            {tab === "trending" && movie.globalScore !== undefined ? <div style={{ color: "#fda4af", fontSize: 11, marginTop: 5 }}>Discovery score {movie.globalScore}/100</div> : null}
          </article>)}
        </div>

        {data ? <footer style={{ marginTop: 42, borderTop: "1px solid #27272a", paddingTop: 18, color: "#71717a", fontSize: 12, lineHeight: 1.7 }}>
          <div>Last generated: {new Date(data.generatedAt).toLocaleString()}</div>
          <div>Sources: {Object.entries(data.sources).map(([key, value]) => key + ": " + value).join(" · ")}</div>
          {data.notices.map((notice) => <p key={notice}>{notice}</p>)}
        </footer> : null}
      </div>
    </main>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div style={{ border: "1px solid #27272a", background: "#111113", borderRadius: 13, padding: 17 }}>
    <div style={{ color: "#fb7185", marginBottom: 12 }}>{icon}</div><div style={{ color: "#a1a1aa", fontSize: 12 }}>{label}</div><div style={{ fontSize: 23, fontWeight: 800, marginTop: 4 }}>{value}</div>
  </div>;
}
function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "13px 14px", border: 0, borderBottom: active ? "2px solid #fb7185" : "2px solid transparent", background: "transparent", color: active ? "#fff" : "#a1a1aa", fontWeight: 700, cursor: "pointer" }}>{children}</button>;
}
