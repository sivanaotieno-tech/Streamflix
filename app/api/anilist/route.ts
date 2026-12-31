import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ANILIST = "https://graphql.anilist.co";

const QUERY = `
query StreamivioAnime($search: String, $page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { currentPage hasNextPage total }
    media(type: ANIME, search: $search, isAdult: false, sort: [POPULARITY_DESC]) {
      id
      idMal
      title { romaji english native }
      description(asHtml: false)
      coverImage { extraLarge large }
      bannerImage
      seasonYear
      episodes
      averageScore
      status
      format
      genres
      siteUrl
    }
  }
}
`;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const search = (params.get("q") || "").trim().slice(0, 100);
  const page = Math.min(20, Math.max(1, Number(params.get("page") || 1)));
  const perPage = Math.min(30, Math.max(1, Number(params.get("limit") || 24)));

  if (search.length === 1) {
    return NextResponse.json({ error: "Search must be at least two characters." }, { status: 400 });
  }

  try {
    const response = await fetch(ANILIST, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: QUERY, variables: { search: search || null, page, perPage } }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const payload = await response.json();
    if (!response.ok || payload.errors?.length) {
      const rateLimited = response.status === 429;
      return NextResponse.json(
        { error: rateLimited ? "AniList is rate-limiting requests. Please retry shortly." : "AniList is temporarily unavailable." },
        { status: rateLimited ? 429 : 502 },
      );
    }

    const pageData = payload.data?.Page;
    const results = (pageData?.media || []).map((item: any) => ({
      id: item.id,
      malId: item.idMal || null,
      title: item.title?.english || item.title?.romaji || item.title?.native || "Untitled anime",
      nativeTitle: item.title?.native || null,
      description: item.description || "",
      cover: item.coverImage?.extraLarge || item.coverImage?.large || null,
      banner: item.bannerImage || null,
      year: item.seasonYear || null,
      episodes: item.episodes || null,
      score: item.averageScore ? item.averageScore / 10 : null,
      status: item.status || null,
      format: item.format || null,
      genres: item.genres || [],
      url: item.siteUrl || null,
      source: "AniList",
    }));

    return NextResponse.json({
      results,
      page: pageData?.pageInfo?.currentPage || page,
      hasNextPage: Boolean(pageData?.pageInfo?.hasNextPage),
      total: pageData?.pageInfo?.total || results.length,
      source: "AniList",
    }, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" },
    });
  } catch {
    return NextResponse.json({ error: "AniList could not be reached. Please retry." }, { status: 502 });
  }
}
