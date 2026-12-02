"use client";

import { useEffect, useState } from "react";

type Props = {
  title: string;
  year?: string;
  type: string;
  imdbId?: string;
  poster?: string | null;
  className?: string;
  imageClassName?: string;
};

export function CatalogPosterImage({
  title,
  year = "",
  type,
  imdbId = "",
  poster: initialPoster = null,
  className = "",
  imageClassName = "h-full w-full object-cover",
}: Props) {
  const [poster, setPoster] = useState(initialPoster);
  const [lookupComplete, setLookupComplete] = useState(Boolean(initialPoster));

  useEffect(() => {
    setPoster(initialPoster);
    setLookupComplete(Boolean(initialPoster));
  }, [initialPoster, title, year, type, imdbId]);

  useEffect(() => {
    if (poster || lookupComplete) return;
    const params = new URLSearchParams({ title, year, type, imdb_id: imdbId });
    const controller = new AbortController();
    fetch("/api/poster?" + params.toString(), { cache: "force-cache", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Poster lookup returned HTTP " + response.status);
        const payload = await response.json();
        if (typeof payload.poster === "string" && payload.poster.startsWith("https://")) {
          setPoster(payload.poster);
        }
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        console.error("Streamivio poster could not be resolved for " + title, error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLookupComplete(true);
      });
    return () => controller.abort();
  }, [imdbId, lookupComplete, poster, title, type, year]);

  return (
    <div className={className}>
      {poster
        ? <img src={poster.startsWith("/api/poster/image?") ? poster : "/api/poster/image?url=" + encodeURIComponent(poster)} alt={title + " poster"} className={imageClassName} loading="lazy" onError={() => setPoster(null)} />
        : <div role="img" aria-label={title + " poster unavailable"} className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 via-zinc-900 to-black p-5 text-center text-sm text-zinc-500">{lookupComplete ? title : "Loading poster…"}</div>}
    </div>
  );
}
