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

const posterLookupTypes = new Set([
  "movie",
  "tv",
  "tvshow",
  "tv show",
  "tvseries",
  "series",
  "anime",
  "documentary",
  "documentaries",
  "kids",
  "reality",
]);

function canLookUpPoster(type: string) {
  return posterLookupTypes.has(type.trim().toLowerCase());
}

function proxiedImageUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const allowed = host === "m.media-amazon.com" ||
      host === "image.tmdb.org" ||
      host === "images.metahub.space" ||
      host.endsWith(".ssl-images-amazon.com");
    return allowed ? "/api/poster/image?url=" + encodeURIComponent(value) : value;
  } catch {
    return value;
  }
}

function canUsePosterAsIs(value: string | null) {
  if (!value) return false;
  if (value.startsWith("/api/poster/image?")) return true;
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === "m.media-amazon.com" ||
      host === "image.tmdb.org" ||
      host === "images.metahub.space" ||
      host.endsWith(".ssl-images-amazon.com");
  } catch {
    return false;
  }
}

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
  const [lookupComplete, setLookupComplete] = useState(
    canUsePosterAsIs(initialPoster) || !canLookUpPoster(type),
  );

  useEffect(() => {
    setPoster(initialPoster);
    setLookupComplete(canUsePosterAsIs(initialPoster) || !canLookUpPoster(type));
  }, [initialPoster, title, year, type, imdbId]);

  useEffect(() => {
    if (lookupComplete || !canLookUpPoster(type)) return;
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
  }, [imdbId, lookupComplete, title, type, year]);

  const displayTitle = title || "Untitled";

  return (
      <div className={className + " relative overflow-hidden"}>
        {poster
          ? <img src={proxiedImageUrl(poster)} alt={displayTitle + " poster"} className={imageClassName} loading="lazy" onError={() => setPoster(null)} />
          : <div
              role="img"
              aria-label={displayTitle + " poster"}
              className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_75%_20%,rgba(168,85,247,.35),transparent_38%),linear-gradient(145deg,#241338,#100d18_55%,#050507)] p-4 text-left"
            >
              <div className="pointer-events-none absolute -right-10 top-1/4 h-40 w-40 rounded-full border border-purple-200/10 shadow-[0_0_70px_rgba(168,85,247,.16)]" />
              <div className="pointer-events-none absolute -right-4 top-[30%] h-28 w-28 rounded-full border border-purple-200/10" />
              <div className="relative text-[9px] font-black tracking-[0.3em] text-purple-200/80">STREAMIVIO</div>
              <div className="relative">
                <p className="line-clamp-3 text-pretty text-lg font-black leading-tight text-white drop-shadow-lg sm:text-xl">{displayTitle}</p>
                <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-purple-200/70">
                  {year || (lookupComplete ? "Featured title" : "Loading artwork")}
                </p>
              </div>
            </div>}
      </div>
  );
}
