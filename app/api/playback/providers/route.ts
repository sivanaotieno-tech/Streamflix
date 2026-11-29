import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type Provider = { id: string; name: string; enabled: boolean; kind: "api" | "direct" | "embed"; note: string };

export async function GET() {
  // BingeAPI is the preferred embed provider; the playback route validates
  // rights server-side before returning a BingeAPI player instruction.
  const providers: Provider[] = [
    { id: "bingeapi", name: "BingeAPI", enabled: process.env.STREAMIVIO_BINGEAPI_ENABLED !== "false", kind: "embed", note: "Primary IMDb-ID embed provider for rights-approved titles; includes episode browsing and subtitles." },
    { id: "streamivio", name: "Streamivio native", enabled: true, kind: "direct", note: "Fallback for authorised MP4/HLS assets in the catalogue or resolver." },
    { id: "vidsrc", name: "Vidsrc adapter", enabled: false, kind: "embed", note: "Not enabled. No provider endpoint or distribution authorization has been verified." },
  ];

  return NextResponse.json({ providers }, { headers: { "Cache-Control": "no-store" } });
}
