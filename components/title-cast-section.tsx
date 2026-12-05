"use client";

import { useEffect, useState } from "react";

export type CastMember = { name: string; imageUrl: string | null };
type TitleMetadata = {
  cast?: string[];
  castMembers?: CastMember[];
  contentRating?: string | null;
  genres?: string[];
  imdbId?: string | null;
  overview?: string;
  rating?: number;
  runtime?: string | null;
  year?: string;
};
type Props = {
  id: string;
  title: string;
  year?: string;
  type: string;
  imdbId?: string;
  tmdbId?: string | number;
};

function CastPortrait({ member }: { member: CastMember }) {
  const [failed, setFailed] = useState(false);
  const [imageUrl, setImageUrl] = useState(member.imageUrl);
  useEffect(() => {
    setImageUrl(member.imageUrl);
    setFailed(false);
    if (member.imageUrl) return;
    const controller = new AbortController();
    fetch("/api/imdb/person?name=" + encodeURIComponent(member.name), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("IMDb portrait lookup returned HTTP " + response.status);
        const payload = await response.json();
        if (typeof payload.imageUrl === "string") setImageUrl(payload.imageUrl);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("IMDb portrait could not be resolved for " + member.name, error);
        }
      });
    return () => controller.abort();
  }, [member.imageUrl, member.name]);
  if (imageUrl && !failed) {
    return <img src={"/api/poster/image?url=" + encodeURIComponent(imageUrl)} alt={member.name + " portrait"} loading="lazy" onError={() => setFailed(true)} className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-white/10" />;
  }
  return <div aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-sm font-bold text-zinc-300 ring-1 ring-white/10">{member.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div>;
}

export function CastMemberGallery({ members }: { members: CastMember[] }) {
  if (!members.length) return null;
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {members.slice(0, 12).map((member) => (
        <li key={member.name} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-3 transition hover:border-sky-300/30 hover:bg-white/[0.06]">
          <CastPortrait member={member} />
          <span className="min-w-0 truncate text-sm font-semibold text-zinc-100">{member.name}</span>
        </li>
      ))}
    </ul>
  );
}

export function TitleCastSection({ id, title, year = "", type, imdbId = "", tmdbId = "" }: Props) {
  const [members, setMembers] = useState<CastMember[]>([]);
  const [details, setDetails] = useState<TitleMetadata | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const loadCast = async () => {
      let resolvedImdbId = imdbId;
      if (!/^tt\d+$/i.test(resolvedImdbId)) {
        const posterParams = new URLSearchParams({ title, year, type, imdb_id: "" });
        const posterResponse = await fetch("/api/poster?" + posterParams.toString(), { signal: controller.signal });
        if (!posterResponse.ok) throw new Error("IMDb ID lookup returned HTTP " + posterResponse.status);
        const posterPayload = await posterResponse.json();
        resolvedImdbId = typeof posterPayload.imdbId === "string" ? posterPayload.imdbId : "";
      }

      const params = new URLSearchParams({ id, title, type, imdb_id: resolvedImdbId, tmdb_id: String(tmdbId) });
      const response = await fetch("/api/title?" + params.toString(), { signal: controller.signal });
      if (!response.ok) throw new Error("Cast lookup returned HTTP " + response.status);
      const payload = await response.json();
      if (payload?.title && typeof payload.title === "object") setDetails(payload.title as TitleMetadata);
      const available = Array.isArray(payload?.title?.castMembers)
        ? payload.title.castMembers.filter((entry: unknown): entry is CastMember =>
            Boolean(entry) && typeof entry === "object" &&
            typeof (entry as CastMember).name === "string" &&
            (typeof (entry as CastMember).imageUrl === "string" || (entry as CastMember).imageUrl === null))
        : [];
      if (available.length) {
        setMembers(available.slice(0, 12));
        return;
      }
      const names = Array.isArray(payload?.title?.cast)
        ? payload.title.cast.filter((name: unknown): name is string => typeof name === "string" && name.trim().length > 0)
        : [];
      setMembers(names.slice(0, 12).map((name: string) => ({ name, imageUrl: null })));
    };

    loadCast()
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Streamivio cast details could not be loaded for " + title, error);
        }
      });
    return () => controller.abort();
  }, [id, imdbId, title, tmdbId, type, year]);

  if (!members.length && !details) return null;

  return (
    <section className="mt-10" aria-label="Cast">
      <h2 className="mb-4 text-xl font-semibold">Cast & details</h2>
      {details && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-zinc-400">
          {typeof details.rating === "number" && details.rating > 0 && <span className="rounded-full bg-amber-400/10 px-3 py-1 font-semibold text-amber-200">IMDb ★ {details.rating.toFixed(1)}</span>}
          {details.year && <span>{details.year}</span>}
          {details.runtime && <span>{details.runtime}</span>}
          {details.contentRating && <span>{details.contentRating}</span>}
          {details.genres?.length ? <span>{details.genres.join(" · ")}</span> : null}
          {details.imdbId && <a className="text-sky-300 hover:text-sky-200" href={"https://www.imdb.com/title/" + details.imdbId + "/"} target="_blank" rel="noreferrer">IMDb ↗</a>}
        </div>
      )}
      {members.length ? <CastMemberGallery members={members} /> : <p className="text-sm text-zinc-500">Cast credits aren’t available for this title right now.</p>}
    </section>
  );
}
