import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let cachedToken = "";
let tokenExpiresAt = 0;

async function getSpotifyToken() {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) return cachedToken;
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Spotify is not configured yet. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to your Vercel environment variables.");
  const basic = Buffer.from(clientId + ":" + clientSecret).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: "Basic " + basic, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Spotify authentication failed. Check the Spotify app credentials and dashboard settings.");
  const data = await response.json();
  if (typeof data.access_token !== "string") throw new Error("Spotify did not return an access token.");
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + Number(data.expires_in || 3600) * 1000;
  return cachedToken;
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
  const type = (request.nextUrl.searchParams.get("type") || "track,album,artist,playlist").trim();
  const allowed = new Set(["track", "album", "artist", "playlist"]);
  const types = type.split(",").filter((value) => allowed.has(value));
  if (q.length < 2) return NextResponse.json({ results: [], message: "Enter at least two characters to search Spotify." });
  if (!types.length) return NextResponse.json({ error: "Choose a valid Spotify category." }, { status: 400 });
  try {
    const token = await getSpotifyToken();
    const url = new URL("https://api.spotify.com/v1/search");
    url.searchParams.set("q", q);
    url.searchParams.set("type", types.join(","));
    url.searchParams.set("limit", "8");
    url.searchParams.set("market", "KE");
    const response = await fetch(url, { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
    if (response.status === 401) { cachedToken = ""; tokenExpiresAt = 0; }
    if (!response.ok) return NextResponse.json({ error: response.status === 429 ? "Spotify is receiving too many requests. Try again shortly." : "Spotify search is temporarily unavailable." }, { status: response.status === 429 ? 429 : 502 });
    const data = await response.json();
    const results = [
      ...(data.tracks?.items || []).map((item: any) => ({ id: item.id, type: "track", name: item.name, artists: item.artists?.map((a: any) => a.name) || [], image: item.album?.images?.[0]?.url || "", spotifyUrl: item.external_urls?.spotify || "", embedUrl: "https://open.spotify.com/embed/track/" + item.id })),
      ...(data.albums?.items || []).map((item: any) => ({ id: item.id, type: "album", name: item.name, artists: item.artists?.map((a: any) => a.name) || [], image: item.images?.[0]?.url || "", spotifyUrl: item.external_urls?.spotify || "", embedUrl: "https://open.spotify.com/embed/album/" + item.id })),
      ...(data.artists?.items || []).map((item: any) => ({ id: item.id, type: "artist", name: item.name, artists: [], image: item.images?.[0]?.url || "", spotifyUrl: item.external_urls?.spotify || "", embedUrl: "" })),
      ...(data.playlists?.items || []).filter(Boolean).map((item: any) => ({ id: item.id, type: "playlist", name: item.name, artists: [item.owner?.display_name || "Spotify playlist"], image: item.images?.[0]?.url || "", spotifyUrl: item.external_urls?.spotify || "", embedUrl: "https://open.spotify.com/embed/playlist/" + item.id })),
    ];
    return NextResponse.json({ results }, { headers: { "Cache-Control": "private, max-age=30" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Spotify search failed." }, { status: 503 });
  }
}
