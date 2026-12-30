import { NextRequest, NextResponse } from "next/server";
import { catalog } from "../../data/catalog";
import { resolveImdbTitle } from "@/lib/imdb-metadata";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type MediaFormat = "mp4" | "hls";
const RIGHTS_STATUSES = new Set(["licensed", "owned", "public_domain"]);

const isSafeHttps = (value: unknown): value is string => {
  if (typeof value !== "string" || value.length > 4096) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
};

const isAllowedEmbed = (value: unknown): value is string => {
  if (!isSafeHttps(value)) return false;
  try {
    const host = new URL(value).hostname.toLowerCase();
    const allowed = (process.env.STREAMIVIO_EMBED_HOSTS || "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
    return allowed.some((domain) => host === domain || host.endsWith("." + domain));
  } catch { return false; }
};

const isImdbId = (value: unknown): value is string =>
  typeof value === "string" && /^tt\d{5,12}$/i.test(value);

const hasRightsRecord = (item: any) =>
  item?.distribution_authorized === true &&
  RIGHTS_STATUSES.has(String(item?.rights_status || "").toLowerCase()) &&
  typeof item?.rights_reference === "string" &&
  item.rights_reference.trim().length > 0;

const normalizeTitle = (value: string) =>
  value.replace(/\s*\(\d{4}\)\s*$/, "").normalize("NFKD").toLocaleLowerCase().replace(/[^a-z0-9]/g, "");

const isTvType = (value: string) =>
  ["tv", "tvshow", "tv show", "series", "tvseries", "tvminiseries", "anime", "documentary", "documentaries", "kids", "reality"]
    .includes(value.replaceAll(" ", "").trim().toLowerCase());

function mediaFormat(value: string, explicit?: unknown): MediaFormat | null {
  const path = (() => { try { return new URL(value).pathname.toLowerCase(); } catch { return ""; } })();
  if (explicit === "hls" || path.endsWith(".m3u8")) return "hls";
  if (explicit === "mp4" || path.endsWith(".mp4")) return "mp4";
  return null;
}

async function resolveConfiguredSource(imdbId: string) {
  const base = (process.env.STREAMIVIO_RESOLVER_URL || "").replace(/\/+$/, "");
  if (!base) return null;
  try {
    const endpoint = new URL("/stream/" + encodeURIComponent(imdbId), base);
    if (endpoint.protocol !== "https:" && endpoint.hostname !== "localhost" && endpoint.hostname !== "127.0.0.1") return null;
    const response = await fetch(endpoint, { cache: "no-store", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const payload: any = await response.json();
    if (payload.available !== true || payload.distribution_authorized !== true || !isSafeHttps(payload.stream_url)) return null;
    const format = mediaFormat(payload.stream_url, payload.format);
    if (!format) return null;
    return { stream_url: payload.stream_url, format };
  } catch (error) {
    console.error("Streamivio authorised resolver failed:", error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const cleanParam = (value: string | null) => (value || "").replace(/[\r\n\t]+/g, " ").trim();
  const id = cleanParam(params.get("id"));
  const title = cleanParam(params.get("title"));
  const requestedType = cleanParam(params.get("type") || "movie").toLowerCase();
  const imdbId = cleanParam(params.get("imdb_id") || params.get("imdbId"));
  const tmdbId = cleanParam(params.get("tmdb_id") || params.get("tmdbId"));
  const season = cleanParam(params.get("season"));
  const episode = cleanParam(params.get("episode"));
  const provider = cleanParam(params.get("provider")).toLowerCase();

  if (!id && !title && !imdbId) return NextResponse.json({ available: false, error: "Choose a title first." }, { status: 400 });
  if ((season && !episode) || (!season && episode) || (season && (!/^\d+$/.test(season) || Number(season) < 1)) || (episode && (!/^\d+$/.test(episode) || Number(episode) < 1))) {
    return NextResponse.json({ available: false, error: "Provide a valid season and episode together." }, { status: 400 });
  }
  if ((season || episode) && !isTvType(requestedType)) return NextResponse.json({ available: false, error: "Season and episode are only valid for TV titles." }, { status: 400 });

  const local = catalog.find((item: any) => String(item.id) === id) ||
    (title ? catalog.find((item: any) => normalizeTitle(String(item.title || "")) === normalizeTitle(title) && isTvType(String(item.type || "")) === isTvType(requestedType)) : undefined);
  const titleId = String((local as any)?.id || id || "");

  let resolvedId = String(
    imdbId ||
    (/^tt\d{5,12}$/i.test(id) ? id : "") ||
    (local as any)?.imdb_id ||
    (local as any)?.imdbId ||
    ""
  ).toLowerCase();
  const resolvedTmdbId = String(tmdbId || (local as any)?.tmdb_id || (local as any)?.tmdbId || (/^\d{1,12}$/.test(id) ? id : "")).trim();
  if (!isImdbId(resolvedId) && title) {
    const match = await resolveImdbTitle(title, String((local as any)?.year || ""), requestedType);
    if (match?.imdbId) resolvedId = match.imdbId.toLowerCase();
  }
  const bingeContentId = isImdbId(resolvedId) ? resolvedId : (/^\d{1,12}$/.test(resolvedTmdbId) ? resolvedTmdbId : "");
  const audio = cleanParam(params.get("audio") || "sub").toLowerCase() === "dub" ? "dub" : "sub";
  const isAnime = ["anime", "animation"].includes(requestedType);
  const varkaiId = isAnime
    ? (/^\d{1,12}$/.test(resolvedTmdbId) ? resolvedTmdbId : /^\d{1,12}$/.test(id) ? id : "")
    : (/^\d{1,12}$/.test(resolvedTmdbId) ? resolvedTmdbId : "");
  if (provider === "vixsrc" && process.env.STREAMIVIO_VIXSRC_ENABLED !== "false" && (isImdbId(resolvedId) || /^\\d{1,12}$/.test(resolvedTmdbId))) {
    const tv = isTvType(requestedType);
    const vixsrcId = isImdbId(resolvedId) ? resolvedId : resolvedTmdbId;
    const playerUrl = tv
      ? `https://vixsrc.to/tv/${encodeURIComponent(vixsrcId)}/${Number(season || 1)}/${Number(episode || 1)}`
      : `https://vixsrc.to/movie/${encodeURIComponent(vixsrcId)}`;
    return NextResponse.json({
      available: true, playback_verified: false, provider: "vixsrc", format: "embed",
      player_url: playerUrl, content_id: vixsrcId, kind: tv ? "tv" : "movie",
      season: tv ? Number(season || 1) : undefined, episode: tv ? Number(episode || 1) : undefined,
      title: (local as any)?.title || title || undefined, source: "vixsrc",
      notice: "VixSRC player selected; title availability is confirmed inside the embedded player."
    }, { headers: { "Cache-Control": "no-store" } });
  }

  if (provider === "varkai" && process.env.STREAMIVIO_VARKAI_ENABLED !== "false" && varkaiId) {
    const tv = isTvType(requestedType);
    const playerUrl = isAnime
      ? `https://varkai.st/embed/anime/${encodeURIComponent(varkaiId)}/${Number(episode || 1)}?audio=${audio}&server=odin`
      : tv
        ? `https://varkai.st/embed/tv/${encodeURIComponent(varkaiId)}/${Number(season || 1)}/${Number(episode || 1)}`
        : `https://varkai.st/embed/movie/${encodeURIComponent(varkaiId)}`;
    return NextResponse.json({
      available: true, playback_verified: false, provider: "varkai", format: "embed",
      player_url: playerUrl, content_id: varkaiId, kind: isAnime ? "anime" : tv ? "tv" : "movie",
      season: tv ? Number(season || 1) : undefined, episode: tv || isAnime ? Number(episode || 1) : undefined,
      audio: isAnime ? audio : undefined, title: (local as any)?.title || title || undefined,
      source: "varkai", notice: "Varkai player selected; its internal server pool handles upstream server selection."
    }, { headers: { "Cache-Control": "no-store" } });
  }

  if (provider === "embedo" && process.env.STREAMIVIO_EMBEDO_ENABLED !== "false" && varkaiId) {
    const tv = isTvType(requestedType);
    const playerUrl = tv
      ? `https://embedo.cc/embed/tv/${encodeURIComponent(varkaiId)}/${Number(season || 1)}/${Number(episode || 1)}?brand=Streamivio`
      : `https://embedo.cc/embed/movie/${encodeURIComponent(varkaiId)}?brand=Streamivio`;
    return NextResponse.json({
      available: true, playback_verified: false, provider: "embedo", format: "embed",
      player_url: playerUrl, content_id: varkaiId, kind: tv ? "tv" : "movie",
      season: tv ? Number(season || 1) : undefined, episode: tv ? Number(episode || 1) : undefined,
      title: (local as any)?.title || title || undefined, source: "embedo",
      notice: "Emb​​edo fallback player selected; stream availability is confirmed by the embedded player."
    }, { headers: { "Cache-Control": "no-store" } });
  }

  const vidsrcId = isImdbId(resolvedId) ? resolvedId : /^\d{1,12}$/.test(resolvedTmdbId) ? resolvedTmdbId : "";
  if (provider === "vidsrc" && process.env.STREAMIVIO_VIDSRC_ENABLED !== "false" && vidsrcId) {
    const tv = isTvType(requestedType);
    const episodePath = tv ? `/${Number(season || 1)}/${Number(episode || 1)}` : "";
    return NextResponse.json({
      available: true,
      playback_verified: false,
      provider: "vidsrc",
      format: "embed",
      player_url: `https://vidsrc.sh/embed/${tv ? "tv" : "movie"}/${encodeURIComponent(vidsrcId)}${episodePath}`,
      content_id: vidsrcId,
      kind: tv ? "tv" : "movie",
      season: tv ? Number(season || 1) : undefined,
      episode: tv ? Number(episode || 1) : undefined,
      title: (local as any)?.title || title || undefined,
      source: "vidsrc",
      notice: "Vidsrc embed selected. Stream availability is confirmed by the embedded player.",
    }, { headers: { "Cache-Control": "no-store" } });
  }
  // BingeAPI is the primary embed provider. Its iframe accepts IMDb IDs directly
  // and reports stream availability in-player.
  if (
    provider !== "vidsrc" &&
    process.env.STREAMIVIO_BINGEAPI_ENABLED !== "false" &&
    Boolean(bingeContentId)
  ) {
    const tv = isTvType(requestedType);
    return NextResponse.json({
      available: true,
      playback_verified: false,
      provider: "bingeapi",
      format: "bingeapi",
      content_id: bingeContentId,
      kind: tv ? "tv" : "movie",
      season: tv ? Number(season || 1) : undefined,
      episode: tv ? Number(episode || 1) : undefined,
      title: (local as any)?.title || title || undefined,
      source: "bingeapi",
      notice: "BingeAPI embed selected. Stream availability is confirmed by the embedded player.",
    }, { headers: { "Cache-Control": "no-store" } });
  }
  if (hasRightsRecord(local)) {
    const localUrl = typeof (local as any)?.video_url === "string" ? (local as any).video_url : "";
    if (localUrl && isSafeHttps(localUrl)) {
      const format = mediaFormat(localUrl, (local as any)?.video_format);
      if (format) return NextResponse.json({ available: true, playback_verified: false, format, stream_url: localUrl, title: (local as any)?.title || title, source: "authorised-catalogue", notice: "The configured source still requires an end-to-end playback check." }, { headers: { "Cache-Control": "no-store" } });
    }
  }

  if (isImdbId(resolvedId)) {
    const resolved = await resolveConfiguredSource(resolvedId);
    if (resolved) return NextResponse.json({ available: true, playback_verified: false, ...resolved, content_id: resolvedId, title: (local as any)?.title || title || undefined, source: "streamivio-authorised-resolver", notice: "The configured source still requires an end-to-end playback check." }, { headers: { "Cache-Control": "no-store" } });
  }

  if (process.env.STREAMIVIO_VIXSRC_ENABLED !== "false" && (isImdbId(resolvedId) || /^\\d{1,12}$/.test(resolvedTmdbId))) {
    const tv = isTvType(requestedType);
    const vixsrcId = isImdbId(resolvedId) ? resolvedId : resolvedTmdbId;
    const playerUrl = tv
      ? `https://vixsrc.to/tv/${encodeURIComponent(vixsrcId)}/${Number(season || 1)}/${Number(episode || 1)}`
      : `https://vixsrc.to/movie/${encodeURIComponent(vixsrcId)}`;
    return NextResponse.json({
      available: true, playback_verified: false, provider: "vixsrc", format: "embed",
      player_url: playerUrl, content_id: vixsrcId, kind: tv ? "tv" : "movie",
      season: tv ? Number(season || 1) : undefined, episode: tv ? Number(episode || 1) : undefined,
      title: (local as any)?.title || title || undefined, source: "vixsrc",
      notice: "VixSRC fallback player selected; title availability is confirmed inside the embedded player."
    }, { headers: { "Cache-Control": "no-store" } });
  }

  if (process.env.STREAMIVIO_VIDSRC_ENABLED !== "false" && vidsrcId) {
    const tv = isTvType(requestedType);
    const episodePath = tv ? `/${Number(season || 1)}/${Number(episode || 1)}` : "";
    const playerUrl = `https://vidsrc.sh/embed/${tv ? "tv" : "movie"}/${encodeURIComponent(vidsrcId)}${episodePath}`;
    return NextResponse.json({
      available: true,
      playback_verified: false,
      provider: "vidsrc",
      format: "embed",
      player_url: playerUrl,
      content_id: vidsrcId,
      kind: tv ? "tv" : "movie",
      season: tv ? Number(season || 1) : undefined,
      episode: tv ? Number(episode || 1) : undefined,
      title: (local as any)?.title || title || undefined,
      source: "vidsrc",
      notice: "Vidsrc embed selected. Stream availability is confirmed by the embedded player.",
    }, { headers: { "Cache-Control": "no-store" } });
  }

  return NextResponse.json({
    available: false,
    playback_verified: false,
    error: "No authorised playback provider is configured for this title. Add a verified rights record and approve its IMDb ID for BingeAPI, or configure an authorised MP4/HLS source.",
    metadata_id: isImdbId(resolvedId) ? resolvedId : undefined,
    tmdb_id: /^\d{1,12}$/.test(resolvedTmdbId) ? resolvedTmdbId : undefined,
  }, { status: 404, headers: { "Cache-Control": "no-store" } });
}
