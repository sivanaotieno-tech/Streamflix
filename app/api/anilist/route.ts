import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ANILIST = "https://graphql.anilist.co";
const QUERY = `
  query StreamivioAnime($page: Int!, $perPage: Int!, $search: String, $sort: [MediaSort]) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { currentPage hasNextPage total }
      media(type: ANIME, isAdult: false, search: $search, sort: $sort) {
        id
        idMal
        title { romaji english native }
        description(asHtml: false)
        coverImage { large extraLarge }
        bannerImage
        seasonYear
        format
        status
        episodes
        averageScore
        genres
        siteUrl
      }
    }
  }
`;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const search = (params.get("q") || "").trim().slice(0, 100);
  const requestedLimit = Number(params.get("limit") || 48);
  const perPage = Number.isFinite(requestedLimit)
    ? Math.min(50, Math.max(1, Math.floor(requestedLimit)))
    : 48;
  const requestedSort = (params.get("sort") || "").toUpperCase();
  const sort = search
    ? ["SEARCH_MATCH", "POPULARITY_DESC", "SCORE_DESC"].includes(requestedSort)
      ? requestedSort
      : "SEARCH_MATCH"
    : ["TRENDING_DESC", "POPULARITY_DESC", "SCORE_DESC", "UPDATED_AT_DESC"].includes(requestedSort)
      ? requestedSort
      : "TRENDING_DESC";

  try {
    const response = await fetch(ANILIST, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "Streamivio/1.0 (AniList catalogue)",
      },
      body: JSON.stringify({
        query: QUERY,
        variables: { page: 1, perPage, search: search || null, sort: [sort] },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const payload = await response.json();
    if (!response.ok || payload.errors?.length) {
      const message = payload.errors?.[0]?.message;
      return NextResponse.json(
        { error: typeof message === "string" ? message : "AniList is temporarily unavailable." },
        { status: response.status === 429 ? 429 : 502 },
      );
    }

    const page = payload.data?.Page;
    const results = (page?.media || []).map((anime: any) => ({
      id: anime.id,
      malId: anime.idMal,
      title: anime.title?.english || anime.title?.romaji || anime.title?.native || "Untitled anime",
      titleRomaji: anime.title?.romaji || null,
      titleNative: anime.title?.native || null,
      overview: anime.description || "",
      poster: anime.coverImage?.extraLarge || anime.coverImage?.large || null,
      banner: anime.bannerImage || null,
      year: anime.seasonYear || null,
      format: anime.format || null,
      status: anime.status || null,
      episodes: anime.episodes || null,
      rating: anime.averageScore ? anime.averageScore / 10 : null,
      genres: anime.genres || [],
      url: anime.siteUrl || null,
      source: "AniList",
      type: "anime",
    }));

    return NextResponse.json(
      { results, pageInfo: page?.pageInfo || null, source: "AniList" },
      {
        headers: {
          "Cache-Control": search
            ? "no-store"
            : "public, max-age=60, s-maxage=180, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "AniList request failed." },
      { status: 502 },
    );
  }
}
