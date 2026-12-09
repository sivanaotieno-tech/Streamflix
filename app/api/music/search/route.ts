import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type VideoResult = { id: string; title: string; channel: string; image: string; youtubeUrl: string; embedUrl: string };

function extractInitialData(html: string): unknown {
  const markers = ["var ytInitialData = ", "ytInitialData = "];
  let start = -1;
  for (const marker of markers) {
    const index = html.indexOf(marker);
    if (index >= 0) { start = index + marker.length; break; }
  }
  if (start < 0) return null;
  while (/\s/.test(html[start] || "")) start++;
  if (html[start] !== "{") return null;
  let depth = 0, inString = false, escaped = false;
  for (let i = start; i < html.length; i++) {
    const char = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) {
      try { return JSON.parse(html.slice(start, i + 1)); } catch { return null; }
    }
  }
  return null;
}

function collectVideos(root: unknown): VideoResult[] {
  const found: VideoResult[] = [];
  const seen = new Set<string>();
  const visit = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) { for (const child of value) visit(child); return; }
    const row = value as Record<string, any>;
    const video = row.videoRenderer;
    if (video && typeof video.videoId === "string" && /^[\w-]{11}$/.test(video.videoId) && !seen.has(video.videoId)) {
      const title = (video.title?.runs || []).map((part: any) => part.text || "").join("").trim();
      const channel = (video.ownerText?.runs || video.shortBylineText?.runs || []).map((part: any) => part.text || "").join("").trim();
      const thumbs = video.thumbnail?.thumbnails || [];
      const image = thumbs.length ? thumbs[thumbs.length - 1].url : "";
      if (title) {
        seen.add(video.videoId);
        found.push({
          id: video.videoId,
          title,
          channel: channel || "YouTube",
          image,
          youtubeUrl: "https://www.youtube.com/watch?v=" + video.videoId,
          embedUrl: "https://www.youtube-nocookie.com/embed/" + video.videoId,
        });
      }
    }
    for (const child of Object.values(row)) visit(child);
  };
  visit(root);
  return found.slice(0, 24);
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
  if (q.length < 2) return NextResponse.json({ results: [], message: "Enter at least two characters." });
  try {
    const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("YouTube search is temporarily unavailable (HTTP " + response.status + ").");
    const html = await response.text();
    const initialData = extractInitialData(html);
    const results = initialData ? collectVideos(initialData) : [];
    if (!results.length) {
      return NextResponse.json({ results: [], error: "YouTube did not return public search results just now. Please try again shortly." }, { status: 502 });
    }
    return NextResponse.json({ results, source: "YouTube public search" }, {
      headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Could not reach YouTube. Please try again.",
    }, { status: 502 });
  }
}
