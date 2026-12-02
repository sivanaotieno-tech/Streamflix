import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const isAllowedImageHost = (hostname: string) =>
  hostname === "m.media-amazon.com" || hostname === "image.tmdb.org" ||
  hostname === "images.metahub.space" || hostname.endsWith(".ssl-images-amazon.com");

function isAllowedImageUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !isAllowedImageHost(url.hostname) || url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const source = request.nextUrl.searchParams.get("url") || "";
  const parsedUrl = isAllowedImageUrl(source);
  if (!parsedUrl) {
    return NextResponse.json({ error: "Unsupported poster image URL." }, { status: 400 });
  }
  let url: URL = parsedUrl;

  try {
    let response: Response | null = null;
    for (let redirects = 0; redirects <= 3; redirects++) {
      response = await fetch(url, {
        cache: "force-cache",
        redirect: "manual",
        headers: { Accept: "image/avif,image/webp,image/png,image/jpeg" },
        signal: AbortSignal.timeout(8000),
      });
      if (response.status < 300 || response.status >= 400) break;

      const location: string | null = response.headers.get("location");
      const nextUrl: URL | null = location ? isAllowedImageUrl(new URL(location, url).toString()) : null;
      if (!nextUrl || redirects === 3) {
        return NextResponse.json({ error: "Poster image redirected to an unsupported host." }, { status: 502 });
      }
      url = nextUrl;
    }

    if (!response?.ok || !response.body) {
      return NextResponse.json({ error: "Poster image is unavailable." }, { status: 502 });
    }

    const contentType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() || "";
    if (!["image/avif", "image/jpeg", "image/png", "image/webp"].includes(contentType)) {
      return NextResponse.json({ error: "Poster source did not return an image." }, { status: 502 });
    }
    const maxImageBytes = 10 * 1024 * 1024;
    const contentLength = Number(response.headers.get("content-length") || 0);
    if (contentLength > maxImageBytes) {
      return NextResponse.json({ error: "Poster image exceeds the size limit." }, { status: 502 });
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxImageBytes) {
        await reader.cancel();
        return NextResponse.json({ error: "Poster image exceeds the size limit." }, { status: 502 });
      }
      chunks.push(value);
    }

    return new NextResponse(Buffer.concat(chunks, totalBytes), {
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000",
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Streamivio poster image proxy failed:", error);
    return NextResponse.json({ error: "Poster image could not be loaded." }, { status: 502 });
  }
}
