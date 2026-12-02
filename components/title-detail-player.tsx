"use client";

import { useState } from "react";
import { isTrustedPlaybackProviderUrl, type PlaybackProvider } from "@/lib/playback-providers";

type Props = {
  id: string;
  title: string;
  kind: "movie" | "tv";
  imdbId?: string;
  tmdbId?: string | number;
  animeId?: string | number;
  isAnime?: boolean;
};

export function TitleDetailPlayer({ id, title, kind, imdbId, tmdbId, animeId, isAnime = false }: Props) {
  const [loading, setLoading] = useState(false);
  const [playerUrl, setPlayerUrl] = useState("");
  const [format, setFormat] = useState("");
  const [error, setError] = useState("");
  const [providers, setProviders] = useState<PlaybackProvider[]>([]);
  const [providerIndex, setProviderIndex] = useState(0);
  const [season, setSeason] = useState("");
  const [episode, setEpisode] = useState("");
  const [audio, setAudio] = useState<"sub" | "dub">("sub");

  async function play() {
    if (kind === "tv" && (!/^\d{1,3}$/.test(season) || Number(season) < 1 || !/^\d{1,4}$/.test(episode) || Number(episode) < 1)) {
      setError("Choose a valid season and episode before playing this series.");
      return;
    }
    setLoading(true);
    setError("");
    setPlayerUrl("");
    setProviders([]);
    setProviderIndex(0);
    try {
      let resolvedTmdbId = tmdbId ? String(tmdbId) : "";
      if (!resolvedTmdbId && imdbId) {
        const detailParams = new URLSearchParams({ id, title, type: isAnime ? "anime" : kind, imdb_id: imdbId });
        try {
          const detailResponse = await fetch("/api/title?" + detailParams.toString(), { cache: "no-store" });
          if (detailResponse.ok) {
            const detailPayload = await detailResponse.json();
            const candidate = String(detailPayload?.title?.tmdbId || detailPayload?.title?.tmdb_id || "");
            if (/^\d{1,12}$/.test(candidate)) resolvedTmdbId = candidate;
          } else {
            console.warn("Streamivio could not look up a TMDB ID for the Varkai playback option.");
          }
        } catch (metadataError) {
          console.warn("Streamivio TMDB title lookup failed; continuing with the other playback sources.", metadataError);
        }
      }
      const params = new URLSearchParams({ id, title, type: isAnime ? "anime" : kind });
      if (imdbId) params.set("imdb_id", imdbId);
      if (resolvedTmdbId) params.set("tmdb_id", resolvedTmdbId);
      if (animeId) params.set("anime_id", String(animeId));
      if (kind === "tv") {
        params.set("season", season);
        params.set("episode", episode);
      }
      if (isAnime) params.set("audio", audio);
      const response = await fetch("/api/playback?" + params.toString(), { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || payload?.available !== true) {
        throw new Error(typeof payload?.error === "string" ? payload.error : "Playback could not be confirmed for this title.");
      }
      if (Array.isArray(payload.providers)) {
        const available = payload.providers.filter((provider: unknown): provider is PlaybackProvider => {
          if (!provider || typeof provider !== "object") return false;
          const value = provider as Partial<PlaybackProvider>;
          return typeof value.id === "string" && typeof value.name === "string" && typeof value.url === "string"
            && isTrustedPlaybackProviderUrl(value.id, value.url);
        });
        if (available.length === 0) throw new Error("The playback service returned no valid provider URLs.");
        setProviders(available);
        setFormat("external");
        setPlayerUrl(available[0].url);
        return;
      }
      const url = typeof payload.stream_url === "string" ? new URL(payload.stream_url) : null;
      if (!url || url.protocol !== "https:" || url.username || url.password) {
        throw new Error("The authorized playback resolver did not return a valid HTTPS player URL.");
      }
      if (!["mp4", "hls", "external"].includes(payload.format)) {
        throw new Error("The authorized playback resolver returned an unsupported media format.");
      }
      setFormat(payload.format);
      setPlayerUrl(url.toString());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Playback is temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }

  function tryNextProvider() {
    const nextIndex = providerIndex + 1;
    const next = providers[nextIndex];
    if (!next) {
      setError("No more playback sources are available for this title.");
      return;
    }
    setProviderIndex(nextIndex);
    setPlayerUrl(next.url);
    setError("");
  }

  function selectProvider(index: number) {
    const provider = providers[index];
    if (!provider) return;
    setProviderIndex(index);
    setPlayerUrl(provider.url);
    setError("");
  }

  return (
    <div className="mt-8">
      {kind === "tv" && (
        <div className="mb-4 grid max-w-md grid-cols-2 gap-3">
          <label className="grid gap-1 text-xs text-zinc-300">Season
            <input type="number" min="1" max="999" step="1" value={season} onChange={(event) => setSeason(event.target.value)} placeholder="Season number" className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white" />
          </label>
          <label className="grid gap-1 text-xs text-zinc-300">Episode
            <input type="number" min="1" max="9999" step="1" value={episode} onChange={(event) => setEpisode(event.target.value)} placeholder="Episode number" className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white" />
          </label>
          {isAnime && <label className="col-span-2 grid gap-1 text-xs text-zinc-300">Audio
            <select value={audio} onChange={(event) => setAudio(event.target.value as "sub" | "dub")} className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white">
              <option value="sub">Japanese audio · subtitles</option>
              <option value="dub">Dubbed audio</option>
            </select>
          </label>}
        </div>
      )}
      <button type="button" onClick={play} disabled={loading} className="rounded-lg bg-[#e50914] px-6 py-3 text-sm font-bold text-white disabled:opacity-60">
        {loading ? "Checking playback…" : playerUrl ? "Reload player" : "Play"}
      </button>
      {playerUrl && providers.length > 0 && <div className="mt-3 flex flex-wrap gap-2" aria-label="Playback sources">
        {providers.map((provider, index) => <button key={provider.id} type="button" onClick={() => selectProvider(index)} aria-pressed={providerIndex === index} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${providerIndex === index ? "border-sky-400 bg-sky-400/15 text-sky-200" : "border-zinc-700 text-zinc-300 hover:bg-zinc-800"}`}>{provider.name}</button>)}
      </div>}
      {error && <p role="status" className="mt-4 text-sm text-amber-300">{error}</p>}
      {playerUrl && (
        <div className="mt-5 overflow-hidden rounded-xl bg-black">
          {(format === "mp4" || format === "hls")
            ? <video key={playerUrl} controls playsInline className="aspect-video w-full" src={playerUrl}>Your browser cannot play this video format.</video>
            : <iframe key={playerUrl} title={"Streamivio player for " + title} src={playerUrl} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onError={tryNextProvider} className="aspect-video w-full border-0" />}
          <p className="px-3 py-2 text-xs text-zinc-400">{providers[providerIndex] ? `Playing via ${providers[providerIndex].name}. If the player does not load, try the next source.` : "Availability can vary by title and region. Only play media you are authorized to access."}</p>
        </div>
      )}
    </div>
  );
}
