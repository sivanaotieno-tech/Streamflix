import { NextRequest, NextResponse } from "next/server";
import { catalog } from "@/app/data/catalog";

export const revalidate = 300;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const id = (params.get("id") || "").trim();
  const title = (params.get("title") || "").trim().toLowerCase();
  if (!id && !title) return NextResponse.json({ error: "Provide a title ID or title." }, { status: 400 });
  const item = catalog.find((entry) => entry.id === id || entry.imdbId === id || entry.title.toLowerCase() === title);
  if (!item) return NextResponse.json({ title: title || id, seasons: [], audio: [], available: false, message: "No episode metadata is present in the Streamivio catalogue yet." });
  const raw = item as typeof item & { seasons?: Array<{ season: number; episodes: Array<{ episode: number; title?: string }> }> };
  const seasons = Array.isArray(raw.seasons) ? raw.seasons : [];
  return NextResponse.json({ id: item.id, title: item.title, type: item.type, seasons, audio: [], available: seasons.length > 0 });
}
