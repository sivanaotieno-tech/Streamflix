"use client";

import { useState } from "react";
import { gamesCatalog } from "../data/games";

export default function GamesPage() {
  const [stelliteOpen, setStelliteOpen] = useState(false);

  return (
    <main className="min-h-screen bg-[#080a16] px-5 py-8 text-white md:px-10">
      <a href="/" className="text-sm text-white/60 transition hover:text-white">← Streamivio</a>

      <header className="mb-8 mt-5 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="font-semibold uppercase tracking-[.25em] text-violet-300">Streamivio Arcade</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">Games</h1>
          <p className="mt-3 max-w-2xl text-white/65">
            Discover games and play browser titles without installing large PC games.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setStelliteOpen(true)}
          className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#111322] shadow-[0_0_28px_#a78bfa35] transition hover:bg-violet-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"
        >
          Browse Stellite Games →
        </button>
      </header>

      <a
        href="/games/gta6"
        className="group relative mb-10 grid overflow-hidden rounded-3xl border border-[#e8a06b]/30 bg-[radial-gradient(ellipse_at_78%_28%,#9b4d344d,transparent_38%),linear-gradient(115deg,#171216,#0b0c12_70%)] shadow-[0_18px_60px_#0008] transition hover:border-[#e8a06b]/65 md:grid-cols-[minmax(220px,0.8fr)_1.2fr]"
      >
        <div className="relative min-h-[300px] overflow-hidden bg-black md:min-h-[390px]">
          <img src="https://www.rockstargames.com/VI/_next/static/media/mapPromoCardMobile.10u5jrd23dmdq.jpg?akim=1&imdensity=1&imwidth=3840" alt="Official Grand Theft Auto VI cover art poster from Rockstar Games" className="absolute inset-0 h-full w-full object-cover object-center transition duration-700 group-hover:scale-[1.03]" />
        </div>
        <div className="relative z-10 flex flex-col justify-center p-7 md:p-10">
          <p className="text-[10px] font-bold uppercase tracking-[.32em] text-[#e8a06b]">Games Spotlight · Rockstar Games</p>
          <h2 className="mt-3 text-4xl font-black uppercase tracking-[-.06em] md:text-6xl">Grand Theft Auto VI</h2>
          <p className="mt-3 max-w-lg text-sm leading-6 text-white/70">Welcome to Leonida. Join Jason and Lucia in Rockstar Games' open-world crime saga set in Vice City and beyond.</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 text-xs">
            <div><dt className="uppercase tracking-widest text-white/40">Release date</dt><dd className="mt-1 font-semibold text-white/85">November 19, 2026</dd></div>
            <div><dt className="uppercase tracking-widest text-white/40">Developer</dt><dd className="mt-1 font-semibold text-white/85">Rockstar Games</dd></div>
            <div><dt className="uppercase tracking-widest text-white/40">Publisher</dt><dd className="mt-1 font-semibold text-white/85">Rockstar Games</dd></div>
            <div><dt className="uppercase tracking-widest text-white/40">Platforms</dt><dd className="mt-1 font-semibold text-white/85">PS5 · Xbox Series X|S</dd></div>
          </dl>
          <span className="mt-7 inline-flex min-h-11 w-fit items-center gap-3 bg-[#e8a06b] px-5 text-xs font-black uppercase tracking-[.16em] text-[#17100d] transition group-hover:bg-[#ffc18f]">Explore GTA VI <span aria-hidden="true">→</span></span>
          <span className="mt-3 text-[10px] text-white/35">Official artwork and game information · Rockstar Games</span>
        </div>
      </a>

      <section className="mb-10 overflow-hidden rounded-3xl border border-violet-300/15 bg-[radial-gradient(ellipse_at_80%_20%,#49306e_0%,transparent_42%),linear-gradient(120deg,#171326,#0d1020_65%,#090b17)] p-6 md:p-9">
        <p className="text-xs font-bold uppercase tracking-[.22em] text-violet-200">External browser game library</p>
        <div className="mt-3 grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h2 className="max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">More games. Less setup.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">
              Browse Stellite’s live marketplace of webports and browser games. Open a title from the embedded catalogue; if Stellite blocks framing for a game, launch it on Stellite in a new tab.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStelliteOpen(true)}
            className="w-fit rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold transition hover:bg-white/20"
          >
            Open game library
          </button>
        </div>
      </section>

      <section aria-labelledby="streamivio-games-heading">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Made for Streamivio</p>
            <h2 id="streamivio-games-heading" className="mt-1 text-2xl font-bold">Streamivio originals</h2>
          </div>
          <span className="text-xs text-white/45">Playable in your browser</span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {gamesCatalog.map((game) => (
            <article key={game.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#111322] shadow-[0_12px_36px_#0005]">
              <img
                src={game.poster}
                alt={`${game.title} poster`}
                className="aspect-video w-full bg-black object-cover"
                loading="lazy"
              />
              <div className="space-y-4 p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">{game.year} · {game.genres.join(" · ")}</p>
                  <h3 className="mt-2 text-xl font-bold">{game.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/65">{game.overview}</p>
                  <p className="mt-3 text-xs text-white/40">{game.platforms.join(" · ")} · {game.developer}</p>
                </div>
                <a
                  href={game.playableUrl}
                  className="inline-flex min-h-11 items-center rounded-xl bg-violet-600 px-5 py-2 text-sm font-bold transition hover:bg-violet-500"
                >
                  Play on Streamivio →
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {stelliteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="stellite-title"
          className="fixed inset-0 z-[100] flex flex-col bg-[#05060b]"
        >
          <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0b0d18] px-4 py-3 md:px-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.22em] text-violet-300">Streamivio Arcade</p>
              <h2 id="stellite-title" className="text-lg font-bold">Stellite Games</h2>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="https://stellite.games/marketplace"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10"
              >
                Open separately ↗
              </a>
              <button
                type="button"
                onClick={() => setStelliteOpen(false)}
                className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#10111a] transition hover:bg-violet-100"
              >
                Close
              </button>
            </div>
          </header>
          <div className="relative min-h-0 flex-1 bg-black">
            <iframe
              title="Stellite Games library"
              src="https://stellite.games/marketplace"
              className="h-full w-full border-0 bg-black"
              allow="autoplay; fullscreen; gamepad"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
          <p className="border-t border-white/10 bg-[#0b0d18] px-4 py-2 text-center text-[11px] text-white/45">
            Stellite is an independent platform. Some games may open in a new tab when their own security settings prevent embedded playback.
          </p>
        </div>
      )}
    </main>
  );
}
