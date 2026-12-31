"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Props = { id: string; title: string; episode: number; subUrl?: string; dubUrl?: string; poster?: string };

function validMediaUrl(value?: string) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return "";
    if (!/\.(m3u8|mp4)$/i.test(url.pathname)) return "";
    return url.toString();
  } catch { return ""; }
}

export default function AnimeWatchPlayer({ id, title, episode, subUrl, dubUrl, poster }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<any>(null);
  const resumeAt = useRef(0);
  const [mode, setMode] = useState<"sub" | "dub">("sub");
  const [resolvedSub, setResolvedSub] = useState("");
  const [resolvedDub, setResolvedDub] = useState("");
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const sub = validMediaUrl(subUrl || resolvedSub);
  const dub = validMediaUrl(dubUrl || resolvedDub);
  const activeUrl = mode === "dub" ? dub : sub;

  const attach = useCallback(async (url: string, position: number) => {
    const video = videoRef.current;
    if (!video) return;
    setBusy(true); setError("");
    hlsRef.current?.destroy(); hlsRef.current = null;
    video.pause(); video.removeAttribute("src"); video.load();
    try {
      if (/\.m3u8(?:$|\?)/i.test(url) && !video.canPlayType("application/vnd.apple.mpegurl")) {
        const existing = (window as any).Hls;
        let Hls = existing;
        if (!Hls) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js";
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("HLS playback support could not be loaded."));
            document.head.appendChild(script);
          });
          Hls = (window as any).Hls;
        }
        if (!Hls?.isSupported()) throw new Error("This browser cannot play this HLS stream.");
        const hls = new Hls({ enableWorker: true, lowLatencyMode: false });
        hlsRef.current = hls;
        hls.on(Hls.Events.ERROR, (_event: any, data: any) => {
          if (data?.fatal) {
            setBusy(false);
            setError("The stream stopped responding. Try loading it again.");
          }
        });
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (position > 0) video.currentTime = position;
          void video.play().catch(() => setPlaying(false));
          setBusy(false);
        });
        hls.loadSource(url); hls.attachMedia(video);
      } else {
        video.src = url;
        video.load();
        const onReady = () => {
          video.removeEventListener("loadedmetadata", onReady);
          if (position > 0 && Number.isFinite(video.duration)) video.currentTime = Math.min(position, Math.max(0, video.duration - 1));
          void video.play().catch(() => setPlaying(false));
          setBusy(false);
        };
        video.addEventListener("loadedmetadata", onReady);
      }
    } catch (cause) {
      setBusy(false);
      setError(cause instanceof Error ? cause.message : "This episode could not be played.");
    }
  }, []);

  useEffect(() => {
    if (!activeUrl && id) {
      let cancelled = false;
      setBusy(true);
      setError("");
      const params = new URLSearchParams({ id, type: "anime", season: "1", episode: String(episode), audio: mode });
      fetch("/api/playback?" + params.toString(), { cache: "no-store" })
        .then(async response => {
          const data = await response.json();
          if (!response.ok || data.available !== true || typeof data.stream_url !== "string") {
            throw new Error(data.error || "No authorised " + mode.toUpperCase() + " stream is registered for this episode.");
          }
          if (!cancelled) {
            if (mode === "sub") setResolvedSub(data.stream_url);
            else setResolvedDub(data.stream_url);
          }
        })
        .catch(error => {
          if (!cancelled) {
            setBusy(false);
            setError(error instanceof Error ? error.message : "Episode source unavailable.");
          }
        });
      return () => { cancelled = true; };
    }
    if (activeUrl) void attach(activeUrl, resumeAt.current);
    else {
      setBusy(false);
      setError(mode === "dub" ? "A dubbed stream is not available for this episode." : "No authorised Sub stream URL was provided for this episode.");
    }
    return () => { hlsRef.current?.destroy(); hlsRef.current = null; };
  }, [activeUrl, attach, mode, id, episode]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const time = () => setCurrent(video.currentTime || 0);
    const meta = () => setDuration(video.duration || 0);
    const play = () => setPlaying(true);
    const pause = () => setPlaying(false);
    video.addEventListener("timeupdate", time); video.addEventListener("loadedmetadata", meta);
    video.addEventListener("play", play); video.addEventListener("pause", pause);
    return () => { video.removeEventListener("timeupdate", time); video.removeEventListener("loadedmetadata", meta); video.removeEventListener("play", play); video.removeEventListener("pause", pause); };
  }, []);

  const switchMode = (next: "sub" | "dub") => {
    if (next === mode || (next === "dub" && !dub)) return;
    resumeAt.current = videoRef.current?.currentTime || current;
    setMode(next);
  };
  const togglePlay = () => { const v = videoRef.current; if (!v) return; if (v.paused) void v.play(); else v.pause(); };
  const fmt = (n: number) => { if (!Number.isFinite(n)) return "00:00"; const m = Math.floor(n / 60); return String(m).padStart(2, "0") + ":" + String(Math.floor(n % 60)).padStart(2, "0"); };
  const fullscreen = () => { const el = videoRef.current?.parentElement; if (el?.requestFullscreen) void el.requestFullscreen(); };

  return (
    <main className="min-h-screen overflow-hidden bg-[#070812] text-white">
      <div className="pointer-events-none fixed inset-0 opacity-30" style={{ background: "radial-gradient(ellipse at 18% 0%, #6935c8 0, transparent 38%), radial-gradient(ellipse at 95% 55%, #153b75 0, transparent 35%)" }} />
      <div className="relative mx-auto max-w-[1500px] px-4 pb-12 pt-5 md:px-8">
        <header className="flex items-center justify-between border-b border-white/10 pb-5">
          <a href="/anime" className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500 text-lg font-black shadow-lg shadow-violet-500/30">S</span><span className="text-sm font-black tracking-[.24em]">STREAMIVIO <span className="text-violet-300">ANIME</span></span></a>
          <a href="/anime" className="rounded-full border border-white/10 px-4 py-2 text-xs font-semibold text-white/65 transition hover:border-violet-300/50 hover:text-white">← Browse anime</a>
        </header>
        <section className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <div><p className="text-[10px] font-bold uppercase tracking-[.32em] text-violet-300">Now watching · Streamivio original player</p><h1 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">{title}</h1><p className="mt-1 text-sm text-white/45">Episode {episode} <span className="px-2 text-white/20">/</span> {mode === "sub" ? "Japanese audio · Subtitles" : "English audio · Dub"}</p></div>
              <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[.04] p-1">
                <button onClick={() => switchMode("sub")} aria-pressed={mode === "sub"} className={"rounded-lg px-4 py-2 text-xs font-bold transition " + (mode === "sub" ? "bg-violet-500 text-white shadow-lg shadow-violet-500/20" : "text-white/50 hover:text-white")}>SUB</button>
                {dub && <button onClick={() => switchMode("dub")} aria-pressed={mode === "dub"} className={"rounded-lg px-4 py-2 text-xs font-bold transition " + (mode === "dub" ? "bg-violet-500 text-white shadow-lg shadow-violet-500/20" : "text-white/50 hover:text-white")}>DUB</button>}
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_25px_90px_rgba(0,0,0,.55)]" onMouseEnter={() => setShowControls(true)} onMouseLeave={() => setShowControls(false)}>
              <div className="relative aspect-video">
                <video ref={videoRef} poster={poster} playsInline preload="metadata" className="h-full w-full bg-black object-contain" onClick={togglePlay} onWaiting={() => setBusy(true)} onCanPlay={() => setBusy(false)} onError={() => { if (activeUrl) { setBusy(false); setError("The selected stream could not be played. Check the source or retry."); } }} />
                {busy && <div className="absolute inset-0 grid place-items-center bg-black/45"><div className="flex flex-col items-center gap-3"><span className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-violet-400" /><span className="text-[10px] font-bold uppercase tracking-[.28em] text-white/65">Preparing your episode</span></div></div>}
                {error && <div className="absolute inset-0 grid place-items-center bg-[#080812]/90 p-6 text-center"><div className="max-w-sm"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-xl text-amber-200">!</div><h2 className="mt-4 text-lg font-bold">Playback interrupted</h2><p className="mt-2 text-sm leading-6 text-white/55">{error}</p><button onClick={() => { resumeAt.current = current; if (activeUrl) void attach(activeUrl, current); }} className="mt-5 rounded-xl bg-violet-500 px-5 py-3 text-xs font-black tracking-wide hover:bg-violet-400">RETRY STREAM</button></div></div>}
                {!busy && !error && showControls && <button onClick={togglePlay} className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/45 text-2xl backdrop-blur-md">{playing ? "Ⅱ" : "▶"}</button>}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent px-4 pb-4 pt-12 transition-opacity" style={{ opacity: showControls || !playing ? 1 : 0 }}>
                  <input aria-label="Seek" type="range" min="0" max={duration || 100} value={Math.min(current, duration || 100)} onChange={e => { const v = videoRef.current; if (v) v.currentTime = Number(e.target.value); }} className="h-1 w-full cursor-pointer accent-violet-400" />
                  <div className="mt-3 flex items-center gap-4"><button onClick={togglePlay} className="text-lg">{playing ? "Ⅱ" : "▶"}</button><span className="font-mono text-[11px] text-white/65">{fmt(current)} <span className="text-white/30">/</span> {fmt(duration)}</span><div className="flex-1" /><button onClick={() => { const v = videoRef.current; if (v) { v.muted = !v.muted; setMuted(v.muted); } }} className="text-sm">{muted || volume === 0 ? "Muted" : "Volume"}</button><input aria-label="Volume" type="range" min="0" max="1" step=".05" value={muted ? 0 : volume} onChange={e => { const value = Number(e.target.value); setVolume(value); setMuted(value === 0); if (videoRef.current) videoRef.current.volume = value; }} className="w-20 accent-violet-400" /><button onClick={fullscreen} className="text-sm">⛶</button></div>
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.035] px-4 py-3"><div className="flex items-center gap-2 text-xs text-white/50"><span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" /> Stream session <span className="text-white/20">·</span> {mode.toUpperCase()} <span className="text-white/20">·</span> HLS / MP4</div><span className="text-[10px] uppercase tracking-[.18em] text-white/30">Your episode. Your settings.</span></div>
          </div>
          <aside className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[.035]">
              {poster ? <img src={poster} alt="" className="aspect-[16/9] w-full object-cover opacity-80" /> : <div className="grid aspect-[16/9] place-items-center bg-gradient-to-br from-violet-950 to-slate-950 text-4xl">✦</div>}
              <div className="p-5"><p className="text-[10px] font-bold uppercase tracking-[.25em] text-violet-300">Episode details</p><h2 className="mt-2 text-lg font-bold">{title}</h2><p className="mt-1 text-sm text-white/45">Episode {episode}</p><div className="mt-4 h-px bg-white/10" /><p className="mt-4 text-xs leading-5 text-white/45">Switch audio versions without losing your place. Playback position is remembered while the new stream loads.</p></div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[.035] p-5"><p className="text-[10px] font-bold uppercase tracking-[.25em] text-white/35">Playback settings</p><div className="mt-4 flex items-center justify-between text-xs"><span className="text-white/55">Audio</span><strong>{mode === "sub" ? "Japanese · Sub" : "English · Dub"}</strong></div><div className="mt-3 flex items-center justify-between text-xs"><span className="text-white/55">Format</span><strong>Auto · HLS / MP4</strong></div><div className="mt-3 flex items-center justify-between text-xs"><span className="text-white/55">Episode</span><strong>#{episode}</strong></div></div>
          </aside>
        </section>
        <footer className="mt-10 border-t border-white/10 pt-5 text-center text-[10px] tracking-wide text-white/25">STREAMIVIO · BUILT FOR THE STORY</footer>
      </div>
    </main>
  );
}
