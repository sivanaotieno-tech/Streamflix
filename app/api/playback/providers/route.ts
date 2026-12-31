import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    providers: [{
      id: "streamivio",
      name: "Streamivio authorised library",
      enabled: true,
      kind: "direct",
      note: "Plays owned, licensed or public-domain MP4 and HLS sources registered in the catalogue."
    }]
  }, { headers: { "Cache-Control": "no-store" } });
}
