import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const providers = [
  { id: "stark", name: "Stark", original: "BingeAPI", order: 1 },
  { id: "shield", name: "S.H.I.E.L.D.", original: "VidSRC", order: 2 },
  { id: "wakanda", name: "Wakanda", original: "VixSRC", order: 3 },
  { id: "quantum", name: "Quantum", original: "Embedo", order: 4 }
];

export async function GET() {
  return NextResponse.json({
    engine: {
      id: "doom",
      name: "DOOM",
      formats: ["mp4", "m3u8"],
      role: "Direct MP4/HLS playback engine",
      enabled: true
    },
    providers: providers.map(provider => ({
      ...provider,
      enabled: false,
      status: "awaiting-authorised-source-adapter",
      note: "Provider identity is registered. Live resolution is disabled until an authorised source endpoint and distribution rights are configured."
    })),
    fallback_order: providers.map(provider => provider.id)
  }, { headers: { "Cache-Control": "no-store" } });
}
