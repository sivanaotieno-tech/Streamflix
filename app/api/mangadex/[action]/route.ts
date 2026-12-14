import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API = "https://api.mangadex.org";
const UUID = /^[0-9a-f-]{36}$/i;

function unavailable() {
  return NextResponse.json(
    {
      detail:
        "MangaDex integration is installed but disabled until MangaDex confirms that this use is permitted for Streamivio.",
      source: "MangaDex",
      enabled: false,
    },
    { status: 503 },
  );
}

async function mangaDex(path: string) {
  const response = await fetch(API + path, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Streamivio/1.0 (MangaDex API integration)",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(
      response.status === 429
        ? "MangaDex is rate-limiting requests. Please retry shortly."
        : "MangaDex is temporarily unavailable.",
    );
  }

  return response.json();
}

/**
 * MangaDex adapter.
 *
 * Enable only after MangaDex has confirmed in writing that this integration
 * is permitted for Streamivio: MANGADEX_ENABLED=true.
 *
 * GET ?action=search&title=...
 * GET ?action=chapters&mangaId=<MangaDex UUID>&language=en
 * GET ?action=pages&chapterId=<MangaDex chapter UUID>
 */
export async function GET(request: Request) {
  if (process.env.MANGADEX_ENABLED !== "true") return unavailable();

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  try {
    if (action === "search") {
      const title = (searchParams.get("title") || "").trim().slice(0, 120);
      if (!title) {
        return NextResponse.json({ detail: "A manga title is required." }, { status: 400 });
      }

      const params = new URLSearchParams({
        title,
        limit: "10",
        "includes[]": "cover_art",
        "order[relevance]": "desc",
      });
      const data = await mangaDex("/manga?" + params.toString());
      return NextResponse.json({
        data: (data.data || []).map((entry: any) => ({
          id: entry.id,
          title: entry.attributes?.title || {},
          altTitles: entry.attributes?.altTitles || [],
          status: entry.attributes?.status || null,
          year: entry.attributes?.year || null,
          contentRating: entry.attributes?.contentRating || null,
          tags: (entry.attributes?.tags || []).map((tag: any) =>
            tag.attributes?.name?.en || Object.values(tag.attributes?.name || {})[0],
          ),
          relationships: entry.relationships || [],
        })),
        source: "MangaDex",
        attribution: "MangaDex",
      });
    }

    if (action === "chapters") {
      const mangaId = searchParams.get("mangaId") || "";
      if (!UUID.test(mangaId)) {
        return NextResponse.json({ detail: "A valid MangaDex manga ID is required." }, { status: 400 });
      }
      const language = (searchParams.get("language") || "en").slice(0, 5);
      const params = new URLSearchParams({
        limit: "100",
        "translatedLanguage[]": language,
        "order[volume]": "asc",
        "order[chapter]": "asc",
        "includes[]": "scanlation_group",
      });
      const data = await mangaDex("/manga/" + mangaId + "/feed?" + params.toString());
      return NextResponse.json({
        data: (data.data || []).map((chapter: any) => ({
          id: chapter.id,
          chapter: chapter.attributes?.chapter || null,
          title: chapter.attributes?.title || "",
          volume: chapter.attributes?.volume || null,
          pages: chapter.attributes?.pages || 0,
          language: chapter.attributes?.translatedLanguage || null,
          externalUrl: chapter.attributes?.externalUrl || null,
          groups: (chapter.relationships || [])
            .filter((relationship: any) => relationship.type === "scanlation_group")
            .map((relationship: any) => ({
              id: relationship.id,
              name: relationship.attributes?.name || "Unknown scanlation group",
            })),
        })),
        source: "MangaDex",
        attribution: "MangaDex and the credited scanlation groups",
      });
    }

    if (action === "pages") {
      const chapterId = searchParams.get("chapterId") || "";
      if (!UUID.test(chapterId)) {
        return NextResponse.json({ detail: "A valid MangaDex chapter ID is required." }, { status: 400 });
      }
      const data = await mangaDex("/at-home/server/" + chapterId);
      return NextResponse.json({
        baseUrl: data.baseUrl,
        chapter: {
          hash: data.chapter?.hash,
          data: data.chapter?.data || [],
          dataSaver: data.chapter?.dataSaver || [],
        },
        source: "MangaDex@Home",
        attribution: "MangaDex and the credited scanlation group",
      });
    }

    return NextResponse.json(
      { detail: "Unknown action. Use search, chapters, or pages." },
      { status: 400 },
    );
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof Error ? error.message : "MangaDex request failed." },
      { status: 502 },
    );
  }
}
