"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BingePlayer from "@/components/BingePlayer";
import { ACTIVE_PROFILE_KEY, FAMILY_PROFILES_KEY } from "@/lib/family-profiles";

type Props = {
  id: string;
  kind: "movie" | "tv" | "anime";
  season?: number;
  episode?: number;
  audio?: string;
};

export default function EmbedPlayback({
  id,
  kind,
  season = 1,
  episode = 1,
  audio = "sub",
}: Props) {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [format, setFormat] = useState("");
  const [url, setUrl] = useState("");
  const [approvedId, setApprovedId] = useState("");
  const [provider, setProvider] = useState("BingeAPI");
  const [fallbackBusy, setFallbackBusy] = useState(false);
  const [fallbackIndex, setFallbackIndex] = useState(0);
  const video = useRef<HTMLVideoElement | null>(null);

  const tryFallback = useCallback(async () => {
    if (fallbackBusy) return;
    setFallbackBusy(true);
    setErr("");
    const providers = ["vixsrc", "vidsrc"];
    try {
      for (let index = fallbackIndex; index < providers.length; index += 1) {
        const params = new URLSearchParams({
          id,
          type: kind,
          title: id,
          provider: providers[index],
        });
        if (kind !== "movie") {
          params.set("season", String(kind === "anime" ? 1 : season));
          params.set("episode", String(episode));
        }
        const response = await fetch("/api/playback?" + params.toString(), {
          cache: "no-store",
        });
        const data = await response.json();
        if (response.ok && data.available && data.format === "embed" && typeof data.player_url === "string") {
          setFallbackIndex(index + 1);
          setProvider(providers[index] === "vixsrc" ? "VixSRC" : "VidSRC");
          setUrl(data.player_url);
          setFormat("embed");
          setApprovedId("");
          return;
        }
      }
      setErr("BingeAPI, VixSRC and VidSRC could not provide a player for this ID. Check the title ID or try again later.");
    } catch {
      setErr("The alternate playback providers could not be reached. Please try again.");
    } finally {
      setFallbackBusy(false);
    }
  }, [fallbackBusy, fallbackIndex, id, kind, season, episode]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        let activeId: string;
        let profiles: unknown;
        try {
          activeId = localStorage.getItem(ACTIVE_PROFILE_KEY) || "adult";
          profiles = JSON.parse(localStorage.getItem(FAMILY_PROFILES_KEY) || "[]");
        } catch (profileError) {
          console.error("Family profile could not be checked for standalone playback", profileError);
          throw new Error("Family profile settings could not be read; standalone playback is blocked for safety.");
        }
        if (Array.isArray(profiles) && profiles.some((profile: unknown) =>
          profile !== null && typeof profile === "object" && "id" in profile &&
          profile.id === activeId && "kids" in profile && profile.kids === true
        )) {
          throw new Error("Standalone playback is unavailable in a kids profile.");
        }

        const params = new URLSearchParams({ id, type: kind, title: id });
        if (kind !== "movie") {
          params.set("season", String(kind === "anime" ? 1 : season));
          params.set("episode", String(episode));
        }
        const response = await fetch("/api/playback?" + params.toString(), { cache: "no-store" });
        const data = await response.json();
        if (!response.ok || !data.available) throw new Error(data.error || "No playable source was returned.");

        if (data.format === "bingeapi") {
          setApprovedId(data.content_id);
          setProvider("BingeAPI");
          setFormat("bingeapi");
        } else if ((data.format === "mp4" || data.format === "hls") && typeof data.stream_url === "string") {
          setFormat(data.format);
          setUrl(data.stream_url);
          setProvider("Streamivio");
        } else if (data.format === "embed" && typeof data.player_url === "string") {
          setFormat("embed");
          setUrl(data.player_url);
          setProvider(data.provider || "External player");
        } else {
          throw new Error("The playback service returned an unsupported media format.");
        }
      } catch (error) {
        if (!cancelled) setErr(error instanceof Error ? error.message : "Playback unavailable.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => { cancelled = true; };
  }, [id, kind, season, episode]);

  useEffect(() => {
    if (format !== "hls" || !url || !video.current) return;
    const element = video.current;
    let hls: any;
    let script: HTMLScriptElement | null = null;
    const attach = () => {
      const Hls = (window as any).Hls;
      if (Hls?.isSupported()) {
        hls = new Hls();
        hls.loadSource(url);
        hls.attachMedia(element);
      } else {
        element.src = url;
      }
    };
    if ((window as any).Hls) attach();
    else {
      script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js";
      script.onload = attach;
      script.onerror = () => setErr("The HLS playback library could not be loaded.");
      document.head.appendChild(script);
    }
    return () => {
      hls?.destroy();
      if (script?.parentNode) script.parentNode.removeChild(script);
    };
  }, [format, url]);

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-black text-white">Connecting Streamivio player…</main>;
  }

  if (err && format !== "bingeapi" && format !== "embed") {
    return (
      <main className="grid min-h-screen place-items-center bg-black p-8 text-center text-amber-200">
        <div className="max-w-xl">
          <p>{err}</p>
          <button type="button" onClick={() => { setErr(""); setFallbackIndex(0); void tryFallback(); }} className="mt-5 rounded-lg bg-white px-5 py-3 text-sm font-bold text-black">
            Try alternate players
          </button>
        </div>
      </main>
    );
  }

  if (format === "bingeapi" && approvedId) {
    return (
      <div className="min-h-screen bg-black p-2 sm:p-4">
        <BingePlayer
          title={id}
          id={approvedId}
          kind={kind === "movie" ? "movie" : "tv"}
          playbackEnabled={true}
          season={season}
          episode={episode}
          onFallback={() => { void tryFallback(); }}
        />
        {fallbackBusy && <p role="status" className="mt-3 text-center text-sm text-zinc-400">Switching to the next available player…</p>}
        {err && <p role="alert" className="mt-3 text-center text-sm text-amber-300">{err}</p>}
      </div>
    );
  }

  if (format === "embed") {
    return (
      <main className="flex min-h-screen flex-col bg-black">
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-white/10 px-4">
          <span className="text-xs text-white/60">Streamivio player · {provider}</span>
          <button
            type="button"
            disabled={fallbackBusy || fallbackIndex >= 2}
            onClick={() => { void tryFallback(); }}
            className="rounded-md border border-white/20 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
          >
            {fallbackBusy ? "Switching…" : fallbackIndex >= 2 ? "No more fallback players" : "Try next player"}
          </button>
        </div>
        {err && <p role="alert" className="px-4 py-2 text-center text-sm text-amber-300">{err}</p>}
        <iframe src={url} title={"Streamivio " + provider + " player"} className="min-h-0 flex-1 w-full bg-black" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      </main>
    );
  }

  return (
    <div className="grid min-h-screen place-items-center bg-black">
      <video ref={video} src={format === "mp4" ? url : undefined} controls autoPlay playsInline className="max-h-screen w-full" />
    </div>
  );
}
