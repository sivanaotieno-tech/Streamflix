"use client";

import { useEffect, useMemo, useState } from "react";
import { ACTIVE_PROFILE_KEY, FAMILY_PROFILES_KEY } from "@/lib/family-profiles";

type Props = {
  title: string;
  id: string;
  kind: "movie" | "tv";
  playbackEnabled: boolean;
  season?: number;
  episode?: number;
  onFallback?: () => void;
  kidsAllowed?: boolean;
};

/** BingeAPI iframe wrapper. The caller must receive server-side playback approval first. */
export default function BingePlayer({ title, id, kind, playbackEnabled, season = 1, episode = 1, onFallback, kidsAllowed = false }: Props) {
  const [error, setError] = useState("");
  const [profileReady, setProfileReady] = useState(false);
  const [kidsProfile, setKidsProfile] = useState(false);
  const normalizedId = id.trim().replace(/^imdb[-_:]/i, "");
  const validId = /^tt\d{5,12}$/i.test(normalizedId) || /^\d{1,12}$/.test(normalizedId);
  const validEpisode = Number.isInteger(season) && season >= 1 && Number.isInteger(episode) && episode >= 1;

  useEffect(() => {
    try {
      const activeId = localStorage.getItem(ACTIVE_PROFILE_KEY) || "adult";
      const profiles = JSON.parse(localStorage.getItem(FAMILY_PROFILES_KEY) || "[]");
      setKidsProfile(Array.isArray(profiles) && profiles.some((profile: unknown) =>
        profile !== null && typeof profile === "object" && "id" in profile && profile.id === activeId && "kids" in profile && profile.kids === true
      ));
    } catch (profileError) {
      console.error("Family profile could not be checked for embedded playback", profileError);
      setKidsProfile(true);
      setError("Family profile settings could not be read; embedded playback is blocked for safety.");
    } finally {
      setProfileReady(true);
    }
  }, []);

  const src = useMemo(() => {
    if (!playbackEnabled || !validId || (kind === "tv" && !validEpisode)) return "";
    const path = kind === "movie"
      ? `/embed/movie/${encodeURIComponent(normalizedId)}`
      : `/embed/tv/${encodeURIComponent(normalizedId)}/${season}/${episode}`;
    const options = new URLSearchParams({
      theme: "dark",
      color: "8b5cf6",
      autoplay: "0",
      episodes: "1",
      next: "1",
      autonext: "1",
      servers: "81,80,94,85,87,86,93,84,82,88,92,91",
    });
    return `https://bingeapi.st${path}?${options.toString()}`;
  }, [playbackEnabled, validId, validEpisode, normalizedId, kind, season, episode]);

  useEffect(() => {
    setError("");
    if (!src) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://bingeapi.st") return;
      const data = event.data;
      if (!data || data.source !== "bingeapi_player" || data.event !== "error") return;
      const message = typeof data.info === "string"
        ? data.info
        : "BingeAPI could not find a playable stream for this title or episode.";
      setError(message);
      // A provider-reported failure is the reliable signal to try the alternate embed.
      onFallback?.();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [src]);

  if (!playbackEnabled) {
    return <div className="flex aspect-video items-center justify-center rounded-2xl border border-white/10 bg-black p-6 text-center text-sm text-zinc-400">BingeAPI playback has not been enabled for this title.</div>;
  }
  if (!profileReady) {
    return <div role="status" className="flex aspect-video items-center justify-center rounded-2xl border border-white/10 bg-black p-6 text-sm text-zinc-400">Checking family profile settings…</div>;
  }
  if (kidsProfile && !kidsAllowed) {
    return <div role="alert" className="flex aspect-video items-center justify-center rounded-2xl border border-amber-500/20 bg-black p-6 text-center text-sm text-amber-200">This title is not available in the kids profile.</div>;
  }
  if (!validId || (kind === "tv" && !validEpisode)) {
    return <div role="alert" className="rounded-xl bg-red-950/40 p-4 text-sm text-red-200">A valid IMDb or TMDB ID and episode selection are required for BingeAPI.</div>;
  }

  return (
    <section aria-label={`BingeAPI player for ${title}`} className="w-full">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
        {error ? (
          <div role="alert" className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-zinc-300">
            <strong className="text-white">BingeAPI playback error</strong>
            <span>{error}</span>
            <button type="button" onClick={() => { setError(""); onFallback?.(); }} className="mt-2 rounded-md border border-white/20 px-3 py-2 text-xs font-semibold hover:bg-white/10">Try another player</button>
          </div>
        ) : (
          <iframe
            key={src}
            src={src}
            title={title}
            className="absolute inset-0 h-full w-full border-0"
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onError={() => { setError("The BingeAPI player frame could not be loaded. Trying Varkai."); onFallback?.(); }}
          />
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-zinc-500">BingeAPI player • Episode browsing, subtitles, quality and fullscreen are provided inside the player.</p>
        {onFallback&&<button type="button" onClick={onFallback} className="shrink-0 rounded-md border border-white/15 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10">Blank screen? Try another player</button>}
      </div>
    </section>
  );
}
