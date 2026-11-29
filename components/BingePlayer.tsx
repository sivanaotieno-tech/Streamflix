"use client";

import { useEffect, useMemo, useState } from "react";

type Props = {
  title: string;
  id: string;
  kind: "movie" | "tv";
  distributionAuthorized: boolean;
  season?: number;
  episode?: number;
};

/** BingeAPI iframe wrapper. The caller must receive server-side playback approval first. */
export default function BingePlayer({ title, id, kind, distributionAuthorized, season = 1, episode = 1 }: Props) {
  const [error, setError] = useState("");
  const normalizedId = id.trim().replace(/^imdb[-_:]/i, "");
  const validId = /^tt\d{5,12}$/i.test(normalizedId) || /^\d{1,12}$/.test(normalizedId);
  const validEpisode = Number.isInteger(season) && season >= 1 && Number.isInteger(episode) && episode >= 1;

  const src = useMemo(() => {
    if (!distributionAuthorized || !validId || (kind === "tv" && !validEpisode)) return "";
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
  }, [distributionAuthorized, validId, validEpisode, normalizedId, kind, season, episode]);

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
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [src]);

  if (!distributionAuthorized) {
    return <div className="flex aspect-video items-center justify-center rounded-2xl border border-white/10 bg-black p-6 text-center text-sm text-zinc-400">Playback is available only after Streamivio verifies distribution approval for this title.</div>;
  }
  if (!validId || (kind === "tv" && !validEpisode)) {
    return <div role="alert" className="rounded-xl bg-red-950/40 p-4 text-sm text-red-200">A valid IMDb ID and episode selection are required for BingeAPI.</div>;
  }

  return (
    <section aria-label={`BingeAPI player for ${title}`} className="w-full">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
        {error ? (
          <div role="alert" className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-zinc-300">
            <strong className="text-white">BingeAPI playback error</strong>
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} className="mt-2 rounded-md border border-white/20 px-3 py-2 text-xs font-semibold hover:bg-white/10">Dismiss</button>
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
            onError={() => setError("The BingeAPI player frame could not be loaded. Please check the connection and try again.")}
          />
        )}
      </div>
      <p className="mt-2 text-xs text-zinc-500">BingeAPI player • Episode browsing, subtitles, quality and fullscreen are provided inside the player.</p>
    </section>
  );
}
