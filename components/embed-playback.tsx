"use client";

import { useEffect, useRef, useState } from "react";
import { ACTIVE_PROFILE_KEY, FAMILY_PROFILES_KEY } from "@/lib/family-profiles";

type Props = { id: string; kind: "movie" | "tv" | "anime"; season?: number; episode?: number; audio?: string };

export default function EmbedPlayback({ id, kind, season = 1, episode = 1, audio = "sub" }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const [format, setFormat] = useState<"mp4" | "hls" | "">("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const activeId = localStorage.getItem(ACTIVE_PROFILE_KEY) || "adult";
        const profiles = JSON.parse(localStorage.getItem(FAMILY_PROFILES_KEY) || "[]");
        if (Array.isArray(profiles) && profiles.some((profile: any) => profile?.id === activeId && profile?.kids === true)) {
          throw new Error("Standalone playback is unavailable in a kids profile.");
        }
        const params = new URLSearchParams({ id, type: kind, season: String(season), episode: String(episode), audio: audio === "dub" ? "dub" : "sub" });
        const response = await fetch("/api/playback?" + params.toString(), { cache: "no-store" });
        const data = await response.json();
        if (!response.ok || data.available !== true) throw new Error(data.error || "No authorised stream is registered for this title.");
        if ((data.format !== "mp4" && data.format !== "hls") || typeof data.stream_url !== "string" || !data.stream_url.startsWith("https://")) {
          throw new Error("The playback service returned an unsupported media source.");
        }
        if (!cancelled) { setFormat(data.format); setUrl(data.stream_url); }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Playback unavailable.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [id, kind, season, episode, audio]);

  useEffect(() => {
    if (!url || format !== "hls" || !videoRef.current) return;
    const video = videoRef.current;
    let hls: any;
    let script: HTMLScriptElement | null = null;
    const attach = () => {
      const Hls = (window as any).Hls;
      if (Hls?.isSupported()) {
        hls = new Hls({ enableWorker: true });
        hls.loadSource(url);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_event: unknown, data: any) => {
          if (data?.fatal) setError("The HLS stream failed. Check source availability and CORS.");
        });
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) video.src = url;
      else setError("This browser cannot play HLS.");
    };
    if ((window as any).Hls) attach();
    else {
      script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js";
      script.async = true;
      script.onload = attach;
      script.onerror = () => setError("HLS playback support could not be loaded.");
      document.head.appendChild(script);
    }
    return () => { hls?.destroy(); if (script?.parentNode) script.parentNode.removeChild(script); };
  }, [url, format]);

  if (loading) return <main className="grid min-h-screen place-items-center bg-black text-white">Connecting to Streamivio playback…</main>;
  if (error) return <main className="grid min-h-screen place-items-center bg-black px-6 text-center text-amber-200"><p>{error}</p></main>;
  return <main className="grid min-h-screen place-items-center bg-black p-4"><video ref={videoRef} controls autoPlay playsInline preload="metadata" className="aspect-video w-full max-w-6xl bg-black" src={format === "mp4" ? url : undefined}>Your browser cannot play this media format.</video></main>;
}
