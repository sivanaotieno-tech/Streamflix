import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Image URLs discovered through Google Images-style search.
// These are third-party hosted fan/design assets; verify licensing before commercial use.
const providers = [
  {
    id: "stark",
    name: "Stark",
    original: "BingeAPI",
    order: 1,
    icon: "https://image.pngaaa.com/113/19113-middle.png",
    iconAlt: "Iron Man arc reactor",
    imageSource: "https://www.pngaaa.com/detail/19113"
  },
  {
    id: "shield",
    name: "S.H.I.E.L.D.",
    original: "VidSRC",
    order: 2,
    icon: "https://cdn.imgbin.com/13/23/11/imgbin-s-h-i-e-l-d-logo-marvel-cinematic-universe-hydra-marvel-comics-black-shield-black-eagle-logo-nhMQDaRgt9yv5xyDj3ux9M2PY.jpg",
    iconAlt: "S.H.I.E.L.D. eagle emblem",
    imageSource: "https://imgbin.com/png/hyMtY8Zk/s-h-i-e-l-d-logo-marvel-cinematic-universe-hydra-marvel-comics-png"
  },
  {
    id: "wakanda",
    name: "Wakanda",
    original: "VixSRC",
    order: 3,
    icon: "https://www.vhv.rs/dpng/d/5-56903_black-panther-logo-png-transparent-png.png",
    iconAlt: "Black Panther emblem",
    imageSource: "https://www.vhv.rs/viewpic/bmTmi_black-panther-logo-png-transparent-png/"
  },
  {
    id: "quantum",
    name: "Quantum",
    original: "Embedo",
    order: 4,
    icon: "https://images.seeklogo.com/logo-png/45/1/ant-man-and-the-wasp-quantumania-logo-png_seeklogo-455812.png",
    iconAlt: "Ant-Man and the Wasp: Quantumania logo",
    imageSource: "https://seeklogo.com/vector-logo/455812/ant-man-and-the-wasp-quantumania"
  }
];

export async function GET() {
  return NextResponse.json({
    engine: {
      id: "doom",
      name: "DOOM",
      formats: ["mp4", "m3u8"],
      role: "Direct MP4/HLS playback engine",
      icon: "https://wallpapers.com/images/featured/dr-doom-png-3oztuhafsmcudyzu.jpg",
      iconAlt: "Doctor Doom mask",
      imageSource: "https://wallpapers.com/dr-doom-png",
      enabled: true
    },
    providers: providers.map(provider => {
      const envName = ({
        stark: "STREAMIVIO_STARK_RESOLVER_URL",
        shield: "STREAMIVIO_SHIELD_RESOLVER_URL",
        wakanda: "STREAMIVIO_WAKANDA_RESOLVER_URL",
        quantum: "STREAMIVIO_QUANTUM_RESOLVER_URL",
      } as Record<string, string>)[provider.id];
      const endpoint = envName ? process.env[envName]?.trim() : "";
      let configured = false;
      try {
        const parsed = endpoint ? new URL(endpoint) : null;
        configured = !!parsed && parsed.protocol === "https:" && !parsed.username && !parsed.password;
      } catch {}
      return {
        ...provider,
        enabled: configured,
        status: configured ? "configured-rights-check-required" : "awaiting-authorised-source-adapter",
        note: configured
          ? "Resolver configured. Each response must include explicit distribution_authorized, rights_status, rights_reference, stream_url and MP4/HLS format."
          : "Set the provider resolver URL only for an authorised source implementing GET /resolve. No scraper or stream bypass is enabled.",
      };
    }),
    fallback_order: providers.map(provider => provider.id)
  }, { headers: { "Cache-Control": "no-store" } });
}
