import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Parse/BingeAPI adapter scaffold. Configure endpoint schema after the public
// Parse build task completes. This scaffold intentionally does not extract,
// relay, or authorize third-party movie stream URLs.
export async function POST(request: NextRequest) {
  if (!process.env.PARSE_API_KEY) {
    return NextResponse.json({ error: "Parse is not configured. Set PARSE_API_KEY on the server." }, { status: 503 });
  }

  // TODO: task 677255c9-d1cb-4c34-89f0-135d96467f43 is building.
  // Once complete, add the scraper ID and endpoint name for a permitted,
  // non-playback data endpoint, and validate its request/response schema.
  return NextResponse.json({
    configured: false,
    provider: "Parse",
    task_id: "677255c9-d1cb-4c34-89f0-135d96467f43",
    message: "Parse key detected. Endpoint details await the scraper build.",
  }, { headers: { "Cache-Control": "no-store" } });
}
