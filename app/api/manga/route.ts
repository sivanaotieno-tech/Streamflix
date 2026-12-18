import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().slice(0, 100);
  const limit = Math.min(25, Math.max(1, Number(searchParams.get("limit") || 24)));
  const page = Math.max(1, Number(searchParams.get("page") || 1));

  try {
    const endpoint = q
      ? "https://api.jikan.moe/v4/manga"
      : "https://api.jikan.moe/v4/top/manga";
    const params = new URLSearchParams({ limit: String(limit), page: String(page), sfw: "false" });
    if (q) params.set("q", q);
    else params.set("filter", "bypopularity");

    const response = await fetch(endpoint + "?" + params.toString(), {
      headers: { "Accept": "application/json", "User-Agent": "Streamivio/1.0 (MAL manga catalogue)" },
      next: { revalidate: 3600 },
    });
    if (!response.ok) {
      return NextResponse.json({ detail: response.status === 429 ? "MyAnimeList metadata is rate-limited. Please retry shortly." : "MyAnimeList metadata is temporarily unavailable." }, { status: response.status === 429 ? 429 : 502 });
    }

    const json = await response.json();
    const data = (json.data || []).map((item: any) => ({
      title: item.title || item.title_english || item.title_japanese || "Untitled manga",
      slug: String(item.mal_id),
      malId: item.mal_id,
      cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || item.images?.webp?.image_url || null,
      synopsis: item.synopsis || "",
      genres: [...(item.genres || []), ...(item.themes || [])].map((tag: any) => tag.name).filter(Boolean),
      year: item.published?.from ? new Date(item.published.from).getFullYear() : item.year || null,
      status: item.status || null,
      chapters: item.chapters || null,
      volumes: item.volumes || null,
      rating: item.score || null,
      authors: (item.authors || []).map((author: any) => author.name).filter(Boolean),
      sourceUrl: item.url || "https://myanimelist.net/manga/" + item.mal_id,
    }));

    return NextResponse.json({
      data,
      count: json.pagination?.items?.total || data.length,
      page: json.pagination?.current_page || page,
      hasNextPage: Boolean(json.pagination?.has_next_page),
      source: "MyAnimeList via Jikan",
    }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ detail: "MyAnimeList catalogue temporarily unavailable. Try again later." }, { status: 502 });
  }
}
