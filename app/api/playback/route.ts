import { NextRequest, NextResponse } from "next/server";
import { catalog } from "@/app/data/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RIGHTS = new Set(["owned", "licensed", "public_domain"]);
const isHttps = (value: unknown): value is string => {
  if (typeof value !== "string" || value.length > 4096) return false;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
};

const PROVIDER_ADAPTERS = [
  { id: "stark", name: "Stark", env: "STREAMIVIO_STARK_RESOLVER_URL" },
  { id: "shield", name: "S.H.I.E.L.D.", env: "STREAMIVIO_SHIELD_RESOLVER_URL" },
  { id: "wakanda", name: "Wakanda", env: "STREAMIVIO_WAKANDA_RESOLVER_URL" },
  { id: "quantum", name: "Quantum", env: "STREAMIVIO_QUANTUM_RESOLVER_URL" },
] as const;

async function resolveConfiguredProvider(input: {
  id: string; imdbId: string; title: string; kind: string;
  season: number; episode: number; audio: string;
}) {
  for (const provider of PROVIDER_ADAPTERS) {
    const endpoint = process.env[provider.env]?.trim();
    if (!endpoint) continue;
    let base: URL;
    try {
      base = new URL(endpoint);
      if (base.protocol !== "https:" || base.username || base.password) continue;
    } catch { continue; }

    try {
      const url = new URL("/resolve", base);
      if (input.imdbId) url.searchParams.set("imdb_id", input.imdbId);
      url.searchParams.set("id", input.id);
      url.searchParams.set("title", input.title);
      url.searchParams.set("type", input.kind);
      url.searchParams.set("season", String(input.season));
      url.searchParams.set("episode", String(input.episode));
      url.searchParams.set("audio", input.audio);
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) continue;
      const payload = await response.json();
      const data = payload?.data && typeof payload.data === "object" ? payload.data : payload;
      const rights = String(data?.rights_status || "").toLowerCase();
      if (data?.distribution_authorized !== true ||
          !RIGHTS.has(rights) ||
          typeof data?.rights_reference !== "string" ||
          !data.rights_reference.trim() ||
          !isHttps(data?.stream_url)) continue;
      const streamUrl = new URL(data.stream_url);
      const path = streamUrl.pathname.toLowerCase();
      const format = data.format === "hls" || path.endsWith(".m3u8") ? "hls" :
        data.format === "mp4" || path.endsWith(".mp4") ? "mp4" : null;
      if (!format) continue;
      return {
        available: true,
        playback_verified: false,
        format,
        stream_url: streamUrl.toString(),
        title: data.title || input.title,
        season: input.season,
        episode: input.episode,
        audio: input.audio,
        source: provider.name,
        provider_id: provider.id,
        engine: "DOOM",
        rights_status: rights,
        rights_reference: data.rights_reference,
        subtitles: Array.isArray(data.subtitles) ? data.subtitles : [],
      };
    } catch {
      continue;
    }
  }
  return null;
}

async function resolvePublicDomainByTitle(title: string) {
  if (!title || title.length < 2) return null;
  const base = (process.env.STREAMIVIO_API_URL || process.env.NEXT_PUBLIC_STREAMIVIO_API_URL || "https://streamivio-oxem0ygwl-sivanaotieno-techs-projects.vercel.app").replace(/\/+$/, "");
  try {
    const searchUrl = new URL("/open/playback/search", base);
    searchUrl.searchParams.set("q", title);
    searchUrl.searchParams.set("limit", "12");
    const searchResponse = await fetch(searchUrl, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!searchResponse.ok) return null;
    const searchPayload = await searchResponse.json();
    const rows = Array.isArray(searchPayload?.results) ? searchPayload.results : [];
    const normalise = (value: unknown) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const wanted = normalise(title);
    const candidate = rows.find((row: any) => normalise(row.title) === wanted) ||
      rows.find((row: any) => normalise(row.title).startsWith(wanted) || wanted.startsWith(normalise(row.title)));
    if (!candidate?.id || !/^[A-Za-z0-9._-]{1,100}$/.test(String(candidate.id))) return null;
    const playbackUrl = new URL("/open/playback/" + encodeURIComponent(String(candidate.id)), base);
    const playbackResponse = await fetch(playbackUrl, { cache: "no-store", signal: AbortSignal.timeout(12000) });
    const media = await playbackResponse.json();
    if (!playbackResponse.ok || media?.available !== true || !isHttps(media.stream_url) ||
        typeof media.rights_reference !== "string" || !media.rights_reference.trim()) return null;
    return {
      available: true,
      playback_verified: true,
      format: "mp4",
      stream_url: media.stream_url,
      player_url: media.embed_url || null,
      title: media.title || candidate.title || title,
      source: "DOOM · Public Domain Cinema",
      engine: "DOOM",
      rights_status: "public_domain",
      rights_reference: media.rights_reference,
      subtitles: [],
      notice: media.notice,
    };
  } catch {
    return null;
  }
}

/** Direct Internet Archive playback for explicit Public Domain Mark / CC0 films. */
async function resolveInternetArchivePublicDomain(title: string) {
  const cleanTitle = title.replace(/[\r\n]+/g, " ").trim().slice(0, 120);
  if (cleanTitle.length < 2) return null;
  const normalise = (value: unknown) => String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  try {
    const search = new URL("https://archive.org/advancedsearch.php");
    search.searchParams.set("q", 'title:"' + cleanTitle.replace(/["\\\\]/g, " ") + '" AND mediatype:movies');
    search.searchParams.append("fl[]", "identifier");
    search.searchParams.append("fl[]", "title");
    search.searchParams.append("fl[]", "licenseurl");
    search.searchParams.set("rows", "12");
    search.searchParams.set("output", "json");
    const response = await fetch(search, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return null;
    const payload = await response.json();
    const docs = Array.isArray(payload?.response?.docs) ? payload.response.docs : [];
    const wanted = normalise(cleanTitle);
    const candidate = docs.find((doc: any) => normalise(doc.title) === wanted) || docs.find((doc: any) => normalise(doc.title).startsWith(wanted) || wanted.startsWith(normalise(doc.title)));
    const identifier = String(candidate?.identifier || "");
    if (!/^[A-Za-z0-9._-]{1,100}$/.test(identifier)) return null;
    const metadataResponse = await fetch("https://archive.org/metadata/" + encodeURIComponent(identifier), { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!metadataResponse.ok) return null;
    const metadataPayload = await metadataResponse.json();
    const metadata = metadataPayload?.metadata || {};
    const license = String(metadata.licenseurl || candidate.licenseurl || "").toLowerCase();
    const rights = String(metadata.rights || "").toLowerCase();
    const publicDomain = license.includes("creativecommons.org/publicdomain/mark/1.0") || license.includes("creativecommons.org/publicdomain/zero/1.0") || rights.includes("public domain");
    if (!publicDomain) return null;
    const files = Array.isArray(metadataPayload?.files) ? metadataPayload.files : [];
    const video = files.find((file: any) => typeof file?.name === "string" && file.name.toLowerCase().endsWith(".mp4") && !file.name.toLowerCase().includes("_thumb") && file.private !== "true" && (!file.source || file.source === "original" || file.source === "derivative"));
    if (!video || !metadataPayload?.server || !metadataPayload?.dir) return null;
    const filePath = video.name.split("/").map(encodeURIComponent).join("/");
    const streamUrl = "https://" + metadataPayload.server + metadataPayload.dir + "/" + filePath;
    if (!isHttps(streamUrl)) return null;
    return { available: true, playback_verified: false, format: "mp4" as const, stream_url: streamUrl, title: String(metadata.title || candidate.title || cleanTitle), source: "Internet Archive · Public Domain", engine: "DOOM", rights_status: "public_domain", rights_reference: license || rights || ("https://archive.org/details/" + identifier), subtitles: [], notice: "Public-domain or CC0 licence metadata checked against Internet Archive. Playback depends on the archive file being available." };
  } catch (error) {
    console.error("[Internet Archive] Public-domain playback lookup failed:", error);
    return null;
  }
}

async function resolveInternetArchiveByIdentifier(identifier: string) {
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(identifier)) return null;
  try {
    const response = await fetch("https://archive.org/metadata/" + encodeURIComponent(identifier), { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return null;
    const payload = await response.json();
    const metadata = payload?.metadata || {};
    const license = String(metadata.licenseurl || "").toLowerCase();
    const rights = String(metadata.rights || "").toLowerCase();
    if (!(license.includes("creativecommons.org/publicdomain/mark/1.0") || license.includes("creativecommons.org/publicdomain/zero/1.0") || rights.includes("public domain"))) return null;
    const files = Array.isArray(payload?.files) ? payload.files : [];
    const video = files.find((file: any) => typeof file?.name === "string" && file.name.toLowerCase().endsWith(".mp4") && !file.name.toLowerCase().includes("_thumb") && file.private !== "true");
    if (!video || !payload?.server || !payload?.dir) return null;
    const filePath = video.name.split("/").map(encodeURIComponent).join("/");
    const streamUrl = "https://" + payload.server + payload.dir + "/" + filePath;
    if (!isHttps(streamUrl)) return null;
    return { available: true, playback_verified: false, format: "mp4" as const, stream_url: streamUrl, title: String(metadata.title || identifier), source: "Internet Archive · Public Domain", engine: "DOOM", rights_status: "public_domain", rights_reference: license || rights || ("https://archive.org/details/" + identifier), subtitles: [], notice: "Public-domain or CC0 licence metadata checked against Internet Archive." };
  } catch (error) { console.error("[Internet Archive] Identifier playback lookup failed:", error); return null; }
}

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const id = (p.get("id") || "").trim();
  const imdbId = (p.get("imdb_id") || p.get("imdbId") || "").trim();
  const title = (p.get("title") || "").trim().toLowerCase();
  const season = Math.max(1, Number(p.get("season") || 1));
  const episode = Math.max(1, Number(p.get("episode") || 1));
  const audio = (p.get("audio") || "sub").toLowerCase() === "dub" ? "dub" : "sub";
  const item = catalog.find((entry) => entry.id === id || entry.imdbId === id ||
    (!!imdbId && entry.imdbId === imdbId) || (!!title && entry.title.toLowerCase() === title));
  const requestedType = (p.get("type") || "").toLowerCase();
  if (id.startsWith("ia-")) {
    const archiveResult = await resolveInternetArchiveByIdentifier(id.slice(3));
    if (archiveResult) return NextResponse.json(archiveResult, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ available: false, playback_verified: false, error: "This Internet Archive item does not expose an MP4 with verified public-domain or CC0 rights." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  if (requestedType === "anime" && id.startsWith("consumet-anilist-")) {
    return NextResponse.json({
      available: false,
      playback_verified: false,
      error: "Consumet supplied anime metadata and episode information, but no authorised media stream is attached to this title. Add an owned, licensed, or public-domain MP4/M3U8 source to enable DOOM playback.",
    }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const providerResult = await resolveConfiguredProvider({
    id,
    imdbId: imdbId || (/^tt\d{5,12}$/.test(id) ? id : ""),
    title: title || item?.title || id,
    kind: (p.get("type") || item?.type || "movie").toLowerCase(),
    season, episode, audio,
  });
  if (providerResult) return NextResponse.json(providerResult, { headers: { "Cache-Control": "no-store" } });
  if (!item && title && (p.get("type") || "movie").toLowerCase() === "movie") {
    const freeTitle = await resolveInternetArchivePublicDomain(title) || await resolvePublicDomainByTitle(title);
    if (freeTitle) return NextResponse.json(freeTitle, { headers: { "Cache-Control": "no-store" } });
  }
  if (item && !(item as typeof item & Record<string, any>).distribution_authorized && (item.type === "movie" || !item.type)) {
    const freeTitle = await resolveInternetArchivePublicDomain(item.title) || await resolvePublicDomainByTitle(item.title);
    if (freeTitle) return NextResponse.json(freeTitle, { headers: { "Cache-Control": "no-store" } });
  }
  if (!item) {
    // Search results from the open catalogue can resolve only through its
    // server-side licence recheck (Internet Archive CC0/Public Domain allowlist).
    if (/^[A-Za-z0-9._-]{1,100}$/.test(id)) {
      const base = (process.env.STREAMIVIO_API_URL || process.env.NEXT_PUBLIC_STREAMIVIO_API_URL || "https://streamivio-oxem0ygwl-sivanaotieno-techs-projects.vercel.app").replace(/\/+$/, "");
      try {
        const response = await fetch(new URL(`/open/playback/${encodeURIComponent(id)}`, base), {
          cache: "no-store", signal: AbortSignal.timeout(12000),
        });
        const payload = await response.json();
        if (response.ok && payload?.available === true && typeof payload.stream_url === "string" && payload.stream_url.startsWith("https://")) {
          return NextResponse.json({
            available: true, playback_verified: true, format: "mp4",
            stream_url: payload.stream_url, player_url: payload.embed_url || null,
            title: payload.title || id, source: "DOOM · Public Domain Cinema",
            engine: "DOOM", rights_status: "public_domain",
            rights_reference: payload.rights_reference, subtitles: [],
            notice: payload.notice,
          }, { headers: { "Cache-Control": "no-store" } });
        }
      } catch {
        // Continue to the normal not-found response; never invent a stream URL.
      }
    }
    return NextResponse.json({ available: false, playback_verified: false, error: "Title not found in the authorised Streamivio catalogue or public-domain playback index." }, { status: 404 });
  }

  const record = item as typeof item & Record<string, any>;
  const episodeRecords = Array.isArray(record.episodes) ? record.episodes : [];
  const episodeRecord = episodeRecords.find((entry: any) =>
    Number(entry?.season || 1) === season && Number(entry?.episode) === episode &&
    (String(entry?.audio || "sub").toLowerCase() === audio)
  );
  const source = episodeRecord || record;
  const rightsStatus = String(source.rights_status || record.rights_status || "").toLowerCase();
  const authorised = source.distribution_authorized === true || record.distribution_authorized === true;
  const rightsReference = source.rights_reference || record.rights_reference;
  if (!authorised || !RIGHTS.has(rightsStatus) || typeof rightsReference !== "string" || !rightsReference.trim()) {
    return NextResponse.json({ available: false, playback_verified: false,
      error: episodeRecord ? "No authorised source is registered for this episode and audio version." :
      "No authorised direct stream is registered for this title. Add an owned, licensed or public-domain MP4/M3U8 source to the Streamivio catalogue." },
      { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const stream = source.video_url;
  if (!isHttps(stream)) return NextResponse.json({ available: false, error: "The authorised stream URL is missing or invalid." }, { status: 404 });
  const path = new URL(stream).pathname.toLowerCase();
  const format = source.video_format === "hls" || path.endsWith(".m3u8") ? "hls" :
    source.video_format === "mp4" || path.endsWith(".mp4") ? "mp4" : null;
  if (!format) return NextResponse.json({ available: false, error: "Only MP4 and M3U8 sources are supported." }, { status: 415 });
  return NextResponse.json({ available: true, playback_verified: false, format, stream_url: stream,
    title: item.title, season, episode, audio, source: "DOOM", engine: "DOOM",
    subtitles: Array.isArray(source.subtitles) ? source.subtitles : [] },
    { headers: { "Cache-Control": "no-store" } });
}
