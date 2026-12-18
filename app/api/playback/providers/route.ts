import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type Provider = { id: string; name: string; enabled: boolean; kind: "api" | "direct" | "embed"; note: string };

export async function GET() {
  // BingeAPI is primary; Varkai provides its own multi-server movie, TV and anime player.
  const providers: Provider[] = [
    { id: "bingeapi", name: "BingeAPI", enabled: process.env.STREAMIVIO_BINGEAPI_ENABLED !== "false", kind: "embed", note: "Primary embed player for movie and TV titles." },
    { id: "varkai", name: "Varkai", enabled: process.env.STREAMIVIO_VARKAI_ENABLED !== "false", kind: "embed", note: "Multi-server movie, TV and Sub/Dub anime player; server selection is handled inside Varkai." },
    { id: "vidsrc", name: "VidSrc", enabled: process.env.STREAMIVIO_VIDSRC_ENABLED !== "false", kind: "embed", note: "Secondary movie and TV embed fallback." },
    { id: "embedo", name: "Emb​​edo", enabled: process.env.STREAMIVIO_EMBEDO_ENABLED !== "false", kind: "embed", note: "Last-resort movie and episode embed fallback." },
    { id: "streamivio", name: "Streamivio native", enabled: true, kind: "direct", note: "Authorised MP4/HLS assets configured in the Streamivio catalogue or resolver." },
  ];

  return NextResponse.json({ providers }, { headers: { "Cache-Control": "no-store" } });
}
