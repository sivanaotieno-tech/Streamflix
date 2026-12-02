import { NextRequest, NextResponse } from "next/server";
import { isAllowedMetadataImage } from "@/lib/imdb-metadata";

const normalize = (value: string) => value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");

export async function GET(request: NextRequest) {
  const name = (request.nextUrl.searchParams.get("name") || "").trim().slice(0, 100);
  if (name.length < 2) {
    return NextResponse.json({ error: "Provide a cast member name." }, { status: 400 });
  }
  const first = Array.from(name)[0]?.toLowerCase() || "";
  const url = "https://v2.sg.media-imdb.com/suggestion/" + encodeURIComponent(first) + "/" + encodeURIComponent(name) + ".json";

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 Streamivio/1.0" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) {
      return NextResponse.json({ imageUrl: null }, { headers: { "Cache-Control": "public, max-age=3600" } });
    }

    const payload: unknown = await response.json();
    const entries = payload && typeof payload === "object" && Array.isArray((payload as { d?: unknown }).d)
      ? (payload as { d: Array<Record<string, unknown>> }).d
      : [];
    const match = entries.find((entry) =>
      typeof entry?.id === "string" &&
      /^nm\d+$/i.test(entry.id) &&
      typeof entry?.l === "string" &&
      normalize(entry.l) === normalize(name),
    );
    const imageUrl = typeof match?.i === "object" && match.i !== null && "imageUrl" in match.i
      ? (match.i as { imageUrl?: unknown }).imageUrl
      : null;
    return NextResponse.json(
      { imageUrl: typeof imageUrl === "string" && isAllowedMetadataImage(imageUrl) ? imageUrl : null },
      { headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch (error) {
    console.error("Streamivio IMDb cast portrait lookup failed:", error);
    return NextResponse.json({ imageUrl: null }, { status: 502 });
  }
}
