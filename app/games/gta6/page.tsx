"use client";

import { useEffect, useRef, useState } from "react";

const GAME_BUILD_URL = process.env.NEXT_PUBLIC_GTA6_WEB_BUILD_URL;

export default function GTA6Page() {
  const [launching, setLaunching] = useState(false);
  const [showNotice, setShowNotice] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const launchGame = () => {
    if (!GAME_BUILD_URL) {
      setShowNotice(true);
      return;
    }
    setLaunching(true);
  };

  const toggleFullscreen = async () => {
    if (!playerRef.current) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await playerRef.current.requestFullscreen();
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#07090d] text-white">
      <div className="relative isolate min-h-screen">
        <div className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_72%_30%,#8b302b55,transparent_38%),radial-gradient(ellipse_at_20%_75%,#d08a3c22,transparent_35%),linear-gradient(125deg,#090b12_0%,#17151a_48%,#08090d_100%)]" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-[52vh] opacity-80" aria-hidden="true">
          <svg viewBox="0 0 1440 520" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
            <defs>
              <linearGradient id="citySky" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#171820" stopOpacity="0" />
                <stop offset="1" stopColor="#050609" stopOpacity="1" />
              </linearGradient>
              <linearGradient id="sunset" x1="0" x2="1">
                <stop offset="0" stopColor="#c65d3f" stopOpacity=".05" />
                <stop offset=".55" stopColor="#e29a58" stopOpacity=".55" />
                <stop offset="1" stopColor="#c65d3f" stopOpacity=".05" />
              </linearGradient>
            </defs>
            <rect width="1440" height="520" fill="url(#citySky)" />
            <circle cx="1040" cy="175" r="115" fill="#d77b50" opacity=".12" />
            <path d="M0 390 70 390 70 260 130 260 130 350 190 350 190 215 250 215 250 380 320 380 320 295 390 295 390 360 455 360 455 190 520 190 520 350 590 350 590 270 650 270 650 390 720 390 720 225 780 225 780 355 840 355 840 170 910 170 910 360 975 360 975 245 1040 245 1040 380 1110 380 1110 205 1170 205 1170 355 1235 355 1235 280 1300 280 1300 380 1370 380 1370 245 1440 245 1440 520 0 520Z" fill="#090b10" />
            <path d="M0 420 95 420 95 330 160 330 160 430 245 430 245 300 315 300 315 430 400 430 400 345 480 345 480 435 560 435 560 315 635 315 635 430 710 430 710 285 790 285 790 430 875 430 875 340 955 340 955 430 1040 430 1040 300 1120 300 1120 430 1200 430 1200 335 1280 335 1280 430 1360 430 1360 315 1440 315 1440 520 0 520Z" fill="#050609" />
            {Array.from({ length: 75 }, (_, i) => {
              const x = (i * 193) % 1420 + 10;
              const y = 330 + ((i * 47) % 135);
              return <rect key={i} x={x} y={y} width="3" height="7" fill={i % 3 === 0 ? "#e5a56b" : "#b8a5a0"} opacity=".42" />;
            })}
            <path d="M0 468 Q360 420 720 470 T1440 460" stroke="url(#sunset)" strokeWidth="3" fill="none" />
          </svg>
        </div>

        <header className="relative z-10 flex items-center justify-between px-6 py-6 md:px-12">
          <a href="/games" className="text-xs font-bold uppercase tracking-[.28em] text-white/65 transition hover:text-white">← Streamivio Arcade</a>
          <span className="rounded-full border border-white/15 bg-black/25 px-4 py-2 text-[10px] font-semibold uppercase tracking-[.24em] text-white/55">Browser game portal</span>
          <a href="/games/gta6/runtime" className="rounded-full border border-[#e8a06b]/40 px-4 py-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#e8a06b] transition hover:bg-[#e8a06b]/10">Runtime Lab ↗</a>
          <a href="/games/gta6/runtime/play" className="rounded-full bg-[#e8a06b] px-4 py-2 text-[10px] font-black uppercase tracking-[.18em] text-black transition hover:bg-[#f2bd8d]">Play Open World ↗</a>
        </header>

        <section className="relative z-10 mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-center px-6 pb-20 pt-8 md:px-12">
          <div className="max-w-3xl">
            <p className="mb-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[.42em] text-[#e7a16d]">
              <span className="h-px w-10 bg-[#e7a16d]" /> Streamivio presents
            </p>
            <p className="mb-1 text-sm font-semibold uppercase tracking-[.5em] text-white/65">Grand Theft Auto</p>
            <h1 className="text-6xl font-black uppercase leading-[.82] tracking-[-.075em] sm:text-7xl md:text-8xl lg:text-[112px]">
              <span className="block">VI</span>
            </h1>
            <p className="mt-8 max-w-xl text-sm leading-7 text-white/65 md:text-base">
              A cinematic game portal built for Streamivio. Enter the player when a compatible, authorized browser build is connected.
            </p>
            <div className="mt-8 grid max-w-3xl gap-5 rounded-2xl border border-white/10 bg-black/35 p-4 sm:grid-cols-[160px_1fr] sm:p-5">
              <img src="https://www.rockstargames.com/VI/_next/static/media/mapPromoCardMobile.10u5jrd23dmdq.jpg?akim=1&imdensity=1&imwidth=3840" alt="Official Grand Theft Auto VI cover art poster from Rockstar Games" className="h-56 w-full rounded-lg object-cover object-center sm:h-full sm:min-h-56" />
              <div className="flex flex-col justify-center">
                <p className="text-[10px] font-bold uppercase tracking-[.3em] text-[#e8a16b]">Official game metadata</p>
                <h2 className="mt-2 text-xl font-black uppercase tracking-tight">Grand Theft Auto VI</h2>
                <p className="mt-2 text-sm leading-6 text-white/65">Jason and Lucia's story unfolds across Leonida, including Vice City, in Rockstar Games' latest open-world adventure.</p>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div><dt className="text-white/40">Release date</dt><dd className="mt-1 font-semibold text-white/85">November 19, 2026</dd></div>
                  <div><dt className="text-white/40">Developer</dt><dd className="mt-1 font-semibold text-white/85">Rockstar Games</dd></div>
                  <div><dt className="text-white/40">Publisher</dt><dd className="mt-1 font-semibold text-white/85">Rockstar Games</dd></div>
                  <div><dt className="text-white/40">Platforms</dt><dd className="mt-1 font-semibold text-white/85">PlayStation 5 · Xbox Series X|S</dd></div>
                </dl>
                <a href="https://www.rockstargames.com/VI/media" target="_blank" rel="noopener noreferrer" className="mt-4 w-fit text-xs font-bold uppercase tracking-wider text-[#e8a16b] underline underline-offset-4 hover:text-[#ffc18f]">Official Rockstar media & artwork ↗</a>
              </div>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={launchGame}
                className="group inline-flex min-h-14 items-center gap-4 rounded-sm bg-[#e8a06b] px-8 text-xs font-black uppercase tracking-[.2em] text-[#17100d] shadow-[0_10px_50px_#d77b5040] transition hover:bg-[#ffc18f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <span className="text-lg transition group-hover:translate-x-1">▶</span>
                Play now
              </button>
              <a href="/games" className="inline-flex min-h-14 items-center border border-white/20 px-7 text-xs font-bold uppercase tracking-[.18em] text-white/75 transition hover:border-white/50 hover:text-white">
                Back to arcade
              </a>
            </div>
            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 text-[10px] font-semibold uppercase tracking-[.2em] text-white/35">
              <span>Fullscreen-ready interface</span>
              <span>Keyboard · Mouse · Gamepad</span>
              <span>Streamivio game portal</span>
            </div>
          </div>
        </section>

        <footer className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/20 px-6 py-4 text-[9px] uppercase tracking-[.2em] text-white/35 backdrop-blur-sm md:px-12">
          <span>STREAMIVIO ARCADE</span>
          <span>Fan-made portal · Not affiliated with Rockstar Games</span>
        </footer>
      </div>

      {showNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="runtime-notice-title">
          <div className="w-full max-w-lg border border-white/15 bg-[#111319] p-7 shadow-2xl md:p-9">
            <p className="text-[10px] font-bold uppercase tracking-[.3em] text-[#e8a06b]">Player status</p>
            <h2 id="runtime-notice-title" className="mt-3 text-2xl font-black uppercase tracking-tight">Browser build not connected</h2>
            <p className="mt-4 text-sm leading-6 text-white/65">
              The Streamivio game portal is ready, but no compatible browser game build is configured yet. An Xbox executable or console data files cannot run directly inside a web page.
            </p>
            <button type="button" onClick={() => setShowNotice(false)} className="mt-7 min-h-11 bg-white px-6 text-xs font-black uppercase tracking-[.18em] text-black transition hover:bg-[#e8a06b]">
              Return to page
            </button>
          </div>
        </div>
      )}

      {launching && GAME_BUILD_URL && (
        <div ref={playerRef} className="fixed inset-0 z-[60] flex flex-col bg-black">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#0c0d11] px-4 py-3">
            <span className="text-xs font-bold uppercase tracking-[.2em] text-white/75">Streamivio · GTA VI player</span>
            <button type="button" onClick={toggleFullscreen} className="rounded border border-white/20 px-4 py-2 text-xs font-bold text-white hover:bg-white/10">
              {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            </button>
          </div>
          <iframe title="Streamivio browser game" src={GAME_BUILD_URL} className="min-h-0 flex-1 border-0 bg-black" allow="autoplay; fullscreen; gamepad; pointer-lock" allowFullScreen />
          <div className="bg-[#0c0d11] px-4 py-2 text-center text-[10px] text-white/40">Browser runtime supplied by the configured game build.</div>
        </div>
      )}
    </main>
  );
}
