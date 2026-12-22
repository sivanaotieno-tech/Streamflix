"use client";

import { useEffect, useState } from "react";
import { gamesCatalog } from "../data/games";

export default function GamesPage() {
  const [activeLibrary, setActiveLibrary] = useState<"stellite" | "playtab" | null>(null);
  const libraryUrl = activeLibrary === "playtab" ? "https://bigpicture.playtab.fun/" : "https://stellite.games/";

  useEffect(() => {
    if (!activeLibrary) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveLibrary(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activeLibrary]);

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
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setActiveLibrary("playtab")} className="rounded-full bg-violet-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-violet-400">
            Open PlayTab →
          </button>
          <button type="button" onClick={() => setActiveLibrary("stellite")} className="rounded-full bg-white px-6 py-3 text-sm font-bold text-[#111322] shadow-[0_0_28px_#a78bfa35] transition hover:bg-violet-100">
            Browse Stellite Games →
          </button>
        </div>
      </header>

      <section className="mb-10 overflow-hidden rounded-3xl border border-violet-300/15 bg-[radial-gradient(ellipse_at_80%_20%,#49306e_0%,transparent_42%),linear-gradient(120deg,#171326,#0d1020_65%,#090b17)] p-6 md:p-9">
        <p className="text-xs font-bold uppercase tracking-[.22em] text-violet-200">External browser game library</p>
        <div className="mt-3 grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h2 className="max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">More games. Less setup.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">
              Browse Stellite’s game library from Streamivio. If Stellite allows embedding, it opens in this window; otherwise, use the in-app desktop window or open it separately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveLibrary("stellite")}
            className="w-fit rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold transition hover:bg-white/20"
          >
            Open game library
          </button>
        </div>
      </section>

      <section className="mb-10 overflow-hidden rounded-3xl border border-cyan-300/15 bg-[#0d1c29] p-6 md:p-9">
        <p className="text-xs font-bold uppercase tracking-[.22em] text-cyan-200">PlayTab · Big Picture</p>
        <div className="mt-3 grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h2 className="max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">Play hundreds of browser games inside Streamivio.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">Open PlayTab’s controller-friendly browser library here. Sign in on PlayTab to access your own saved games and collections.</p>
          </div>
          <button type="button" onClick={() => setActiveLibrary("playtab")} className="w-fit rounded-xl bg-cyan-300 px-5 py-3 text-sm font-bold text-[#07131a] transition hover:bg-cyan-200">
            Play in Streamivio →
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

      {activeLibrary && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="stellite-title"
          className="fixed inset-0 z-[100] flex flex-col bg-[#05060b]"
        >
          <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0b0d18] px-4 py-3 md:px-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.22em] text-violet-300">Streamivio Arcade</p>
              <h2 id="stellite-title" className="text-lg font-bold">{activeLibrary === "playtab" ? "PlayTab · Big Picture" : "Stellite Games"}</h2>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={libraryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10"
              >
                Open separately ↗
              </a>
              <button
                type="button"
                onClick={() => setActiveLibrary(null)}
                className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#10111a] transition hover:bg-violet-100"
              >
                Close
              </button>
            </div>
          </header>
          <div className="relative min-h-0 flex-1 bg-black">
            <iframe
              title={activeLibrary === "playtab" ? "PlayTab Big Picture library" : "Stellite Games library"}
              src={libraryUrl}
              className="h-full w-full border-0 bg-black"
              allow="autoplay; fullscreen; gamepad"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
          <p className="border-t border-white/10 bg-[#0b0d18] px-4 py-2 text-center text-[11px] text-white/45">
            {activeLibrary === "playtab" ? "PlayTab is an independent game platform. If its browser blocks embedding, use “Open separately”." : "Stellite is an independent game platform. If its page refuses to display here, use “Open separately”."}
          </p>
        </div>
      )}
    </main>
  );
}
