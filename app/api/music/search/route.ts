import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
  if (q.length < 2) return NextResponse.json({ results: [], message: "Enter at least two characters." });

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) {
    return NextResponse.json({
      error: "YouTube search is not configured yet. Add YOUTUBE_API_KEY in Vercel → Project Settings → Environment Variables, then redeploy."
    }, { status: 503 });
  }

  try {
    const url = new URL("https://www.googleapis.com/youtube/v3/search");
    url.searchParams.set("part", "snippet");
    url.searchParams.set("type", "video");
    url.searchParams.set("videoEmbeddable", "true");
    url.searchParams.set("videoSyndicated", "true");
    url.searchParams.set("maxResults", "24");
    url.searchParams.set("q", q);
    url.searchParams.set("key", key);

    const response = await fetch(url, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) {
      const reason = data?.error?.errors?.[0]?.reason;
      const message = reason === "quotaExceeded"
        ? "YouTube search quota has been reached. Try again later."
        : "YouTube search is temporarily unavailable. Check the API key and YouTube Data API v3 settings.";
      return NextResponse.json({ error: message }, { status: response.status === 403 ? 503 : response.status });
    }

    const results = (data.items || []).flatMap((item: any) => {
      const id = item.id?.videoId;
      if (!id) return [];
      const snippet = item.snippet || {};
      return [{
        id,
        title: snippet.title || "Untitled video",
        channel: snippet.channelTitle || "YouTube",
        image: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || "",
        youtubeUrl: "https://www.youtube.com/watch?v=" + id,
        embedUrl: "https://www.youtube-nocookie.com/embed/" + id,
      }];
    });

    return NextResponse.json({ results, source: "YouTube Data API" }, {
      headers: { "Cache-Control": "private, max-age=60" }
    });
  } catch {
    return NextResponse.json({ error: "Could not reach YouTube. Please try again." }, { status: 502 });
  }
}
