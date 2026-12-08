"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, ExternalLink, Gamepad2, Github, Search, ShieldCheck } from "lucide-react";

type Download = { platform: string; label: string; url: string; size: string };
type Game = {
  id: string;
  title: string;
  genre: string;
  version: string;
  description: string;
  repo: string;
  release: string;
  license: string;
  downloads: Download[];
  note?: string;
};

const games: Game[] = [
  {
    id: "supertuxkart",
    title: "SuperTuxKart",
    genre: "Racing",
    version: "1.5",
    description: "A colourful 3D kart racer with grand prix cups, battle arenas, time trials and local multiplayer.",
    repo: "https://github.com/supertuxkart/stk-code",
    release: "https://github.com/supertuxkart/stk-code/releases/tag/1.5",
    license: "GPL-3.0-or-later",
    downloads: [
      { platform: "Windows", label: "Windows 64-bit installer", url: "https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5-installer-x86_64.exe", size: "690 MiB" },
      { platform: "Linux", label: "Linux 64-bit archive", url: "https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5-linux-x86_64.tar.gz", size: "701 MiB" },
      { platform: "macOS", label: "macOS universal ZIP", url: "https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5-mac-signed.zip", size: "716 MiB" },
      { platform: "Android", label: "Android APK", url: "https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5.apk", size: "175 MiB" }
    ]
  },
  {
    id: "luanti",
    title: "Luanti",
    genre: "Sandbox",
    version: "5.18.1",
    description: "An open voxel sandbox and game platform. Explore community worlds, build, craft and create your own game modes.",
    repo: "https://github.com/luanti-org/luanti",
    release: "https://github.com/luanti-org/luanti/releases/tag/5.18.1",
    license: "LGPL-2.1+",
    downloads: [
      { platform: "Windows", label: "Windows 64-bit ZIP", url: "https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti-5.18.1-win64.zip", size: "17 MiB" },
      { platform: "Windows", label: "Windows installer", url: "https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti-5.18.1.exe", size: "12 MiB" },
      { platform: "Android", label: "Android APK (ARM64)", url: "https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti-5.18.1-arm64-v8a.apk", size: "17 MiB" },
      { platform: "macOS", label: "macOS Apple Silicon ZIP", url: "https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti_5.18.1_macos12.3_arm64.zip", size: "13 MiB" }
    ]
  },
  {
    id: "warzone2100",
    title: "Warzone 2100",
    genre: "Strategy",
    version: "4.7.0",
    description: "A sci-fi real-time strategy game with base building, research, unit design and a full campaign.",
    repo: "https://github.com/Warzone2100/warzone2100",
    release: "https://github.com/Warzone2100/warzone2100/releases/tag/4.7.0",
    license: "GPL-2.0+",
    downloads: [
      { platform: "Windows", label: "Windows installer", url: "https://github.com/Warzone2100/warzone2100/releases/download/4.7.0/warzone2100_win_installer.exe", size: "372 MiB" },
      { platform: "Linux", label: "Linux x86_64 Flatpak", url: "https://github.com/Warzone2100/warzone2100/releases/download/4.7.0/warzone2100_linux_x86_64.flatpak", size: "889 MiB" },
      { platform: "macOS", label: "macOS universal ZIP", url: "https://github.com/Warzone2100/warzone2100/releases/download/4.7.0/warzone2100_macOS_universal.zip", size: "1.04 GiB" }
    ]
  },
  {
    id: "mindustry",
    title: "Mindustry",
    genre: "Strategy",
    version: "Build 160.8",
    description: "Build automated production lines, manage resources and defend your factory from waves of enemies.",
    repo: "https://github.com/Anuken/Mindustry",
    release: "https://github.com/Anuken/Mindustry/releases/tag/v160.8",
    license: "GPL-3.0",
    downloads: [
      { platform: "Windows", label: "Desktop JAR (Java required)", url: "https://github.com/Anuken/Mindustry/releases/download/v160.8/Mindustry.jar", size: "85 MiB" },
      { platform: "Linux", label: "Desktop JAR (Java required)", url: "https://github.com/Anuken/Mindustry/releases/download/v160.8/Mindustry.jar", size: "85 MiB" },
      { platform: "macOS", label: "Desktop JAR (Java required)", url: "https://github.com/Anuken/Mindustry/releases/download/v160.8/Mindustry.jar", size: "85 MiB" }
    ],
    note: "The desktop JAR needs a compatible Java runtime installed."
  },
  {
    id: "openra",
    title: "OpenRA",
    genre: "Strategy",
    version: "2025-03-30",
    description: "A modern open-source engine for classic real-time strategy games, with community-maintained mods and online play.",
    repo: "https://github.com/OpenRA/OpenRA",
    release: "https://github.com/OpenRA/OpenRA/releases/tag/release-20250330",
    license: "GPL-3.0",
    downloads: [
      { platform: "Windows", label: "Windows 64-bit installer", url: "https://github.com/OpenRA/OpenRA/releases/download/release-20250330/OpenRA-release-20250330-x64.exe", size: "58 MiB" },
      { platform: "Windows", label: "Windows portable ZIP", url: "https://github.com/OpenRA/OpenRA/releases/download/release-20250330/OpenRA-release-20250330-x64-winportable.zip", size: "70 MiB" },
      { platform: "macOS", label: "macOS disk image", url: "https://github.com/OpenRA/OpenRA/releases/download/release-20250330/OpenRA-release-20250330.dmg", size: "152 MiB" }
    ],
    note: "OpenRA is an engine and mod platform. Check each mod's asset requirements and licence before installing optional content."
  },
  {
    id: "endless-sky",
    title: "Endless Sky",
    genre: "Adventure",
    version: "0.11.4",
    description: "A 2D space-trading and exploration game. Pilot ships, trade goods, complete missions and discover new systems.",
    repo: "https://github.com/endless-sky/endless-sky",
    release: "https://github.com/endless-sky/endless-sky/releases/tag/v0.11.4",
    license: "GPL-3.0",
    downloads: [
      { platform: "Windows", label: "Windows 64-bit installer", url: "https://github.com/endless-sky/endless-sky/releases/download/v0.11.4/EndlessSky-v0.11.4-win64-setup.exe", size: "347 MiB" },
      { platform: "Windows", label: "Windows 64-bit ZIP", url: "https://github.com/endless-sky/endless-sky/releases/download/v0.11.4/EndlessSky-win64-v0.11.4.zip", size: "354 MiB" },
      { platform: "macOS", label: "macOS disk image", url: "https://github.com/endless-sky/endless-sky/releases/download/v0.11.4/Endless-Sky-v0.11.4.dmg", size: "362 MiB" },
      { platform: "Linux", label: "Linux AppImage", url: "https://github.com/endless-sky/endless-sky/releases/download/v0.11.4/Endless_Sky-v0.11.4-x86_64.AppImage", size: "348 MiB" }
    ]
  },
  {
    id: "shattered-pixel-dungeon",
    title: "Shattered Pixel Dungeon",
    genre: "Roguelike",
    version: "4.0.3",
    description: "A turn-based roguelike dungeon crawler with randomly generated floors, challenging enemies and distinct heroes.",
    repo: "https://github.com/00-Evan/shattered-pixel-dungeon",
    release: "https://github.com/00-Evan/shattered-pixel-dungeon/releases/tag/v4.0.3",
    license: "GPL-3.0",
    downloads: [
      { platform: "Windows", label: "Windows ZIP", url: "https://github.com/00-Evan/shattered-pixel-dungeon/releases/download/v4.0.3/ShatteredPD-v4.0.3-Windows.zip", size: "104 MiB" },
      { platform: "Android", label: "Android APK", url: "https://github.com/00-Evan/shattered-pixel-dungeon/releases/download/v4.0.3/ShatteredPD-v4.0.3-Android.apk", size: "29 MiB" },
      { platform: "macOS", label: "macOS ZIP", url: "https://github.com/00-Evan/shattered-pixel-dungeon/releases/download/v4.0.3/ShatteredPD-v4.0.3-macOS.zip", size: "105 MiB" },
      { platform: "Linux", label: "Linux ZIP", url: "https://github.com/00-Evan/shattered-pixel-dungeon/releases/download/v4.0.3/ShatteredPD-v4.0.3-Linux.zip", size: "108 MiB" }
    ]
  }
];

const platforms = ["All platforms", "Windows", "Android", "Linux", "macOS"];
const genres = ["All genres", ...Array.from(new Set(games.map((game) => game.genre)))];

export default function DownloadGamesPage() {
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("All platforms");
  const [genre, setGenre] = useState("All genres");

  const filtered = useMemo(() => games.filter((game) => {
    const matchesQuery = (game.title + " " + game.description + " " + game.genre).toLowerCase().includes(query.toLowerCase());
    const matchesPlatform = platform === "All platforms" || game.downloads.some((download) => download.platform === platform);
    const matchesGenre = genre === "All genres" || game.genre === genre;
    return matchesQuery && matchesPlatform && matchesGenre;
  }), [query, platform, genre]);

  return (
    <main className="min-h-screen bg-[#080812] px-4 py-6 text-white sm:px-7 md:px-12 md:py-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="text-sm font-semibold text-zinc-400 transition hover:text-white">← Back to Streamivio</Link>
          <span className="rounded-full border border-fuchsia-400/25 bg-fuchsia-400/10 px-3 py-1 text-xs font-bold text-fuchsia-200">GITHUB GAME LIBRARY</span>
        </div>

        <section className="relative mt-7 overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-violet-950 via-[#17112c] to-[#09090f] p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-fuchsia-600/20 blur-3xl" />
          <div className="relative max-w-3xl">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[.28em] text-fuchsia-300"><Gamepad2 className="h-4 w-4" /> Streamivio Arcade</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Download games.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">A growing collection of open-source games and community-built ports. Choose your platform and download directly from the project's official GitHub release.</p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-zinc-300">
              <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1.5">7 games</span>
              <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1.5">Official project releases</span>
              <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1.5">Windows · Android · Linux · macOS</span>
            </div>
          </div>
        </section>

        <section className="mt-7 grid gap-3 md:grid-cols-[1fr_190px_190px]">
          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3">
            <Search className="h-4 w-4 text-zinc-500" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search games..." className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-500" />
          </label>
          <select value={platform} onChange={(event) => setPlatform(event.target.value)} className="rounded-xl border border-white/10 bg-[#171421] px-4 py-3 text-sm text-white outline-none">
            {platforms.map((item) => <option key={item}>{item}</option>)}
          </select>
          <select value={genre} onChange={(event) => setGenre(event.target.value)} className="rounded-xl border border-white/10 bg-[#171421] px-4 py-3 text-sm text-white outline-none">
            {genres.map((item) => <option key={item}>{item}</option>)}
          </select>
        </section>

        <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
          <span>{filtered.length} games available</span>
          <span>Downloads are served by GitHub</span>
        </div>

        <section className="mt-4 grid gap-4 lg:grid-cols-2">
          {filtered.map((game, index) => {
            const availableDownloads = game.downloads.filter((download) => platform === "All platforms" || download.platform === platform);
            return (
              <article key={game.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111b] shadow-xl shadow-black/20">
                <div className="flex min-h-36 items-center gap-4 bg-gradient-to-br from-violet-950/80 via-[#21162e] to-[#10101a] p-5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-300/20 bg-fuchsia-400/10 text-fuchsia-200"><Gamepad2 className="h-8 w-8" /></div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[.2em] text-fuchsia-300">{game.genre} · v{game.version}</p>
                    <h2 className="mt-1 text-2xl font-black">{game.title}</h2>
                    <p className="mt-1 text-xs text-zinc-400">Source licence: {game.license}</p>
                  </div>
                  <span className="ml-auto hidden rounded-full border border-white/10 px-3 py-1 text-[10px] text-zinc-400 sm:inline">#{String(index + 1).padStart(2, "0")}</span>
                </div>
                <div className="space-y-4 p-5">
                  <p className="text-sm leading-6 text-zinc-300">{game.description}</p>
                  {game.note && <p className="rounded-lg border border-amber-300/15 bg-amber-300/[.05] px-3 py-2 text-xs leading-5 text-amber-100/80">{game.note}</p>}
                  <div className="flex flex-wrap gap-2">
                    <a href={game.repo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/5"><Github className="h-3.5 w-3.5" /> Source code <ExternalLink className="h-3 w-3" /></a>
                    <a href={game.release} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/5">All release files <ExternalLink className="h-3 w-3" /></a>
                  </div>
                  <div className="border-t border-white/10 pt-4">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[.2em] text-zinc-500">Choose a download</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {availableDownloads.map((download) => (
                        <a key={download.url} href={download.url} className="group flex min-w-0 items-center gap-3 rounded-xl border border-violet-300/15 bg-violet-400/[.06] px-3 py-3 transition hover:border-fuchsia-300/50 hover:bg-fuchsia-400/10">
                          <ArrowDownToLine className="h-4 w-4 shrink-0 text-fuchsia-300" />
                          <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold text-white">{download.label}</span><span className="mt-1 block text-[10px] text-zinc-500">{download.platform} · {download.size}</span></span>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
          {filtered.length === 0 && <div className="rounded-2xl border border-white/10 bg-white/[.03] p-10 text-center text-sm text-zinc-400 lg:col-span-2">No games match those filters. Try another search or platform.</div>}
        </section>

        <section className="mt-8 rounded-2xl border border-emerald-300/15 bg-emerald-300/[.04] p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-100"><ShieldCheck className="h-4 w-4" /> Safe download notes</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-5 text-zinc-400">
            <li>Every download button points to the named project's GitHub release, not an unknown mirror.</li>
            <li>Check the publisher, release notes and file hash when the project provides one. Scan downloaded files before opening them.</li>
            <li>Some projects have separate licences for code, music, artwork or optional game data. Read the project notices before redistributing or monetising anything.</li>
            <li>Streamivio links to releases; it does not rehost or modify the developers' installers.</li>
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
