import { NextRequest, NextResponse } from "next/server";
import { resolveImdbTitle } from "@/lib/imdb-metadata";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const title = (params.get("title") || "").trim().slice(0, 100);
  const year = (params.get("year") || "").trim().slice(0, 4);
  const type = (params.get("type") || "movie").trim().toLowerCase();
  const requestedImdbId = (params.get("imdb_id") || "").trim();

  const acceptedTypes = ["movie", "tv", "tvshow", "tv show", "tvseries", "series", "anime", "documentary", "documentaries", "kids", "reality"];
  if (title.length < 2 || !acceptedTypes.includes(type)) {
    return NextResponse.json({ poster: null }, { status: 400, headers: { "Cache-Control": "public, max-age=300" } });
  }

  try {
    const match = await resolveImdbTitle(title, year, type, requestedImdbId);
    return NextResponse.json(
      { poster: match?.poster || null, imdbId: match?.imdbId || null, cast: match?.cast || [] },
      { headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch (error) {
    console.error("Streamivio poster lookup failed:", error);
    return NextResponse.json({ poster: null }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" } });
  }
}
