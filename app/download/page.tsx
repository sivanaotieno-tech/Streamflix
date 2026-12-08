"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Gamepad2, Monitor, Smartphone, Apple, Terminal, Search } from "lucide-react";

type Device = "Windows" | "Android" | "Linux" | "macOS";
type Download = { device: Device; label: string; file: string; size: string; url: string };
type Game = { id: string; title: string; genre: string; version: string; description: string; downloads: Download[]; note?: string };

const games: Game[] = [
  {
    id: "supertuxkart", title: "SuperTuxKart", genre: "Racing", version: "1.5",
    description: "A colourful 3D kart racer with grand prix cups, battle arenas, time trials and multiplayer.",
    downloads: [
      { device: "Windows", label: "Windows 64-bit installer", file: ".exe", size: "690 MiB", url: "https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5-installer-x86_64.exe" },
      { device: "Windows", label: "Windows portable archive", file: ".zip", size: "880 MiB", url: "https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5-win.zip" },
      { device: "Android", label: "Android installer", file: ".apk", size: "175 MiB", url: "https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5.apk" },
      { device: "Linux", label: "Linux 64-bit archive", file: ".tar.gz", size: "701 MiB", url: "https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5-linux-x86_64.tar.gz" },
      { device: "macOS", label: "macOS universal package", file: ".zip", size: "716 MiB", url: "https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5-mac-signed.zip" }
    ]
  },
  {
    id: "luanti", title: "Luanti", genre: "Sandbox", version: "5.18.1",
    description: "An open voxel sandbox platform. Explore community worlds, build, craft and create your own game modes.",
    downloads: [
      { device: "Windows", label: "Windows 64-bit installer", file: ".exe", size: "12 MiB", url: "https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti-5.18.1.exe" },
      { device: "Windows", label: "Windows 64-bit portable", file: ".zip", size: "17 MiB", url: "https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti-5.18.1-win64.zip" },
      { device: "Android", label: "Android ARM64 installer", file: ".apk", size: "17 MiB", url: "https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti-5.18.1-arm64-v8a.apk" },
      { device: "Linux", label: "Linux x86_64 package", file: "package", size: "Use project packages", url: "https://github.com/luanti-org/luanti/releases/tag/5.18.1" },
      { device: "macOS", label: "macOS Apple Silicon package", file: ".zip", size: "13 MiB", url: "https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti_5.18.1_macos12.3_arm64.zip" }
    ]
  },
  {
    id: "warzone2100", title: "Warzone 2100", genre: "Strategy", version: "4.7.0",
    description: "A sci-fi real-time strategy game featuring base building, research, unit design and a full campaign.",
    downloads: [
      { device: "Windows", label: "Windows installer", file: ".exe", size: "372 MiB", url: "https://github.com/Warzone2100/warzone2100/releases/download/4.7.0/warzone2100_win_installer.exe" },
      { device: "Windows", label: "Windows portable archive", file: ".zip", size: "375 MiB", url: "https://github.com/Warzone2100/warzone2100/releases/download/4.7.0/warzone2100_win_x64_archive.zip" },
      { device: "Linux", label: "Linux x86_64 Flatpak", file: ".flatpak", size: "889 MiB", url: "https://github.com/Warzone2100/warzone2100/releases/download/4.7.0/warzone2100_linux_x86_64.flatpak" },
      { device: "macOS", label: "macOS universal package", file: ".zip", size: "1.04 GiB", url: "https://github.com/Warzone2100/warzone2100/releases/download/4.7.0/warzone2100_macOS_universal.zip" }
    ]
  },
  {
    id: "openra", title: "OpenRA", genre: "Strategy", version: "2025-03-30",
    description: "A modern open-source engine for classic real-time strategy games, with community-maintained mods and online play.",
    downloads: [
      { device: "Windows", label: "Windows 64-bit installer", file: ".exe", size: "58 MiB", url: "https://github.com/OpenRA/OpenRA/releases/download/release-20250330/OpenRA-release-20250330-x64.exe" },
      { device: "Windows", label: "Windows portable archive", file: ".zip", size: "70 MiB", url: "https://github.com/OpenRA/OpenRA/releases/download/release-20250330/OpenRA-release-20250330-x64-winportable.zip" },
      { device: "macOS", label: "macOS disk image", file: ".dmg", size: "152 MiB", url: "https://github.com/OpenRA/OpenRA/releases/download/release-20250330/OpenRA-release-20250330.dmg" }
    ],
    note: "OpenRA is an engine and mod platform. Some mods require separately supplied original game assets."
  },
  {
    id: "endless-sky", title: "Endless Sky", genre: "Space adventure", version: "0.11.4",
    description: "A 2D space-trading and exploration game. Pilot ships, trade goods, complete missions and discover new systems.",
    downloads: [
      { device: "Windows", label: "Windows 64-bit installer", file: ".exe", size: "347 MiB", url: "https://github.com/endless-sky/endless-sky/releases/download/v0.11.4/EndlessSky-v0.11.4-win64-setup.exe" },
      { device: "Windows", label: "Windows portable archive", file: ".zip", size: "354 MiB", url: "https://github.com/endless-sky/endless-sky/releases/download/v0.11.4/EndlessSky-win64-v0.11.4.zip" },
      { device: "Linux", label: "Linux AppImage", file: ".AppImage", size: "348 MiB", url: "https://github.com/endless-sky/endless-sky/releases/download/v0.11.4/Endless_Sky-v0.11.4-x86_64.AppImage" },
      { device: "macOS", label: "macOS disk image", file: ".dmg", size: "362 MiB", url: "https://github.com/endless-sky/endless-sky/releases/download/v0.11.4/Endless-Sky-v0.11.4.dmg" }
    ]
  },
  {
    id: "shattered-pixel-dungeon", title: "Shattered Pixel Dungeon", genre: "Roguelike", version: "4.0.3",
    description: "A turn-based roguelike dungeon crawler with randomly generated floors, challenging enemies and distinct heroes.",
    downloads: [
      { device: "Windows", label: "Windows package", file: ".zip", size: "104 MiB", url: "https://github.com/00-Evan/shattered-pixel-dungeon/releases/download/v4.0.3/ShatteredPD-v4.0.3-Windows.zip" },
      { device: "Android", label: "Android installer", file: ".apk", size: "29 MiB", url: "https://github.com/00-Evan/shattered-pixel-dungeon/releases/download/v4.0.3/ShatteredPD-v4.0.3-Android.apk" },
      { device: "Linux", label: "Linux package", file: ".zip", size: "108 MiB", url: "https://github.com/00-Evan/shattered-pixel-dungeon/releases/download/v4.0.3/ShatteredPD-v4.0.3-Linux.zip" },
      { device: "macOS", label: "macOS package", file: ".zip", size: "105 MiB", url: "https://github.com/00-Evan/shattered-pixel-dungeon/releases/download/v4.0.3/ShatteredPD-v4.0.3-macOS.zip" }
    ]
  },
  {
    id: "mindustry", title: "Mindustry", genre: "Factory / Tower defence", version: "160.8",
    description: "Build automated production lines, manage resources and defend your factory from waves of enemies.",
    downloads: [
      { device: "Windows", label: "Desktop game (Java required)", file: ".jar", size: "85 MiB", url: "https://github.com/Anuken/Mindustry/releases/download/v160.8/Mindustry.jar" },
      { device: "Linux", label: "Desktop game (Java required)", file: ".jar", size: "85 MiB", url: "https://github.com/Anuken/Mindustry/releases/download/v160.8/Mindustry.jar" },
      { device: "macOS", label: "Desktop game (Java required)", file: ".jar", size: "85 MiB", url: "https://github.com/Anuken/Mindustry/releases/download/v160.8/Mindustry.jar" }
    ],
    note: "The desktop JAR needs a compatible Java runtime."
  }
];

const deviceOptions: { name: Device; icon: typeof Monitor; detail: string }[] = [
  { name: "Windows", icon: Monitor, detail: "EXE installers and portable builds" },
  { name: "Android", icon: Smartphone, detail: "APK installers" },
  { name: "Linux", icon: Terminal, detail: "AppImage and Linux archives" },
  { name: "macOS", icon: Apple, detail: "DMG and Mac packages" }
];

export default function DownloadGamesPage() {
  const [device, setDevice] = useState<Device>("Windows");
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All genres");
  const genres = useMemo(() => ["All genres", ...Array.from(new Set(games.map((game) => game.genre)))], []);
  const visible = useMemo(() => games.filter((game) =>
    game.title.toLowerCase().includes(query.toLowerCase()) &&
    (genre === "All genres" || game.genre === genre) &&
    game.downloads.some((download) => download.device === device)
  ), [device, query, genre]);

  return (
    <main className="min-h-screen bg-[#080812] px-4 py-6 text-white sm:px-7 md:px-12 md:py-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="text-sm font-semibold text-zinc-400 hover:text-white">← Back to Streamivio</Link>
          <span className="rounded-full border border-fuchsia-400/25 bg-fuchsia-400/10 px-3 py-1 text-xs font-bold text-fuchsia-200">STREAMIVIO GAME LIBRARY</span>
        </div>
        <section className="relative mt-7 overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-violet-950 via-[#17112c] to-[#09090f] p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-fuchsia-600/20 blur-3xl" />
          <div className="relative max-w-3xl">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[.28em] text-fuchsia-300"><Gamepad2 className="h-4 w-4" /> Streamivio Arcade</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Game downloads.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">Pick your device to see compatible builds. Download buttons point straight to the game's published GitHub release asset — no release-page click-through.</p>
            <p className="mt-3 text-xs text-zinc-400">7 games · Official project builds · Multi-device downloads</p>
          </div>
        </section>

        <section className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
          {deviceOptions.map(({ name, icon: Icon, detail }) => (
            <button key={name} onClick={() => setDevice(name)} className={`rounded-2xl border p-4 text-left transition ${device === name ? "border-fuchsia-400/60 bg-fuchsia-400/10 shadow-lg shadow-fuchsia-950/30" : "border-white/10 bg-white/[.035] hover:bg-white/[.07]"}`}>
              <Icon className={`h-6 w-6 ${device === name ? "text-fuchsia-300" : "text-zinc-400"}`} />
              <span className="mt-3 block text-base font-bold">{name}</span>
              <span className="mt-1 block text-xs text-zinc-500">{detail}</span>
            </button>
          ))}
        </section>

        <section className="mt-5 grid gap-3 sm:grid-cols-[1fr_220px]">
          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3">
            <Search className="h-4 w-4 text-zinc-500" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${device} games...`} className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-500" />
          </label>
          <select value={genre} onChange={(event) => setGenre(event.target.value)} className="rounded-xl border border-white/10 bg-[#171421] px-4 py-3 text-sm text-white outline-none">
            {genres.map((item) => <option key={item}>{item}</option>)}
          </select>
        </section>

        <div className="mt-5 flex items-center justify-between text-xs text-zinc-500">
          <span>{visible.length} {device} games</span>
          <span>Direct GitHub release assets</span>
        </div>

        <section className="mt-4 grid gap-4 lg:grid-cols-2">
          {visible.map((game, index) => (
            <article key={game.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111b] shadow-xl shadow-black/20">
              <div className="flex min-h-32 items-center gap-4 bg-gradient-to-br from-violet-950/80 via-[#21162e] to-[#10101a] p-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-300/20 bg-fuchsia-400/10 text-fuchsia-200"><Gamepad2 className="h-7 w-7" /></div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[.2em] text-fuchsia-300">{game.genre} · v{game.version}</p>
                  <h2 className="mt-1 text-xl font-black">{game.title}</h2>
                </div>
                <span className="ml-auto text-xs text-zinc-600">#{String(index + 1).padStart(2, "0")}</span>
              </div>
              <div className="space-y-4 p-5">
                <p className="text-sm leading-6 text-zinc-300">{game.description}</p>
                {game.note && <p className="rounded-lg border border-amber-300/15 bg-amber-300/[.05] px-3 py-2 text-xs leading-5 text-amber-100/80">{game.note}</p>}
                <div className="border-t border-white/10 pt-4">
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-[.2em] text-zinc-500">Available {device} files</p>
                  <div className="grid gap-2">
                    {game.downloads.filter((item) => item.device === device).map((item) => (
                      <a key={item.url} href={item.url} className="group flex min-w-0 items-center gap-3 rounded-xl border border-violet-300/15 bg-violet-400/[.06] px-3 py-3 transition hover:border-fuchsia-300/50 hover:bg-fuchsia-400/10">
                        <ArrowDownToLine className="h-5 w-5 shrink-0 text-fuchsia-300" />
                        <span className="min-w-0 flex-1"><span className="block text-xs font-bold text-white">{item.label}</span><span className="mt-1 block text-[10px] text-zinc-500">{item.file} · {item.size}</span></span>
                        <span className="text-xs font-bold text-fuchsia-200">Download</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
          {visible.length === 0 && <div className="rounded-2xl border border-white/10 bg-white/[.03] p-10 text-center text-sm text-zinc-400 lg:col-span-2">No {device} games match that search. Try another title or genre.</div>}
        </section>

        <section className="mt-8 rounded-2xl border border-emerald-300/15 bg-emerald-300/[.04] p-5">
          <h2 className="text-sm font-bold text-emerald-100">Download information</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-5 text-zinc-400">
            <li>Download links target the actual asset URL published in the project's GitHub Releases, not a Streamivio or GitHub release webpage.</li>
            <li>GitHub may internally redirect the file request to its file CDN; the visitor is not sent to a release listing page.</li>
            <li>Windows downloads are installers or archives where available. A website cannot execute a downloaded EXE inside the browser; install and run it on the device after download.</li>
            <li>Check each project's licence and scan downloaded files before installing. Streamivio does not repackage these files.</li>
          </ul>
        </section>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} Streamivio Arcade</span>
          <Link href="/games" className="font-semibold text-fuchsia-300 hover:text-fuchsia-200">Play browser games →</Link>
        </footer>
      </div>
    </main>
  );
}
