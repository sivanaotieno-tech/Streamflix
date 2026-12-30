import { NextRequest, NextResponse } from "next/server";
import { getImdbMetadata, resolveImdbTitle } from "@/lib/imdb-metadata";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const title = (params.get("title") || params.get("q") || "").trim().slice(0, 100);
  const suppliedId = (params.get("imdb_id") || params.get("imdbId") || params.get("id") || "").trim();
  const year = (params.get("year") || "").trim().slice(0, 4);
  const type = (params.get("type") || "movie").trim().toLowerCase();
  const validId = /^tt\\d{5,12}$/i.test(suppliedId);

  if (!validId && title.length < 2) {
    return NextResponse.json({ available: false, error: "Provide an IMDb ID or a title with at least two characters." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const match = validId
      ? null
      : await resolveImdbTitle(title, year, type);
    const imdbId = validId ? suppliedId : match?.imdbId || "";
    if (!imdbId) {
      return NextResponse.json({ available: false, error: "No exact IMDb title match was found." }, { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    const metadata = await getImdbMetadata(imdbId, type);
    return NextResponse.json({
      available: true,
      imdbId,
      match,
      metadata,
      metadataAvailable: Boolean(metadata),
      source: "IMDb title suggestion + Cinemeta metadata",
      message: metadata ? "IMDb ID and title metadata resolved." : "IMDb ID resolved; extended metadata is temporarily unavailable.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Streamivio IMDb endpoint failed:", error);
    return NextResponse.json({ available: false, error: "IMDb lookup is temporarily unavailable. Please retry." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
