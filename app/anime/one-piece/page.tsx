import Link from "next/link";
import { StreamivioLogo } from "@/components/streamivio-logo";

export const revalidate = 1800;

const ONE_PACE_WATCH_URL = "https://onepace.net/en/watch";
const ONE_PACE_RELEASES_URL = "https://onepace.net/en/releases";

const FALLBACK_ARCS = [
  "Romance Dawn", "Orange Town", "Syrup Village", "Gaimon", "Baratie",
  "Arlong Park", "The Adventures of Buggy's Crew", "Loguetown",
  "Reverse Mountain", "Whisky Peak", "The Trials of Koby-Meppo",
  "Little Garden", "Drum Island", "Alabasta", "Jaya", "Skypiea",
  "Long Ring Long Land", "Water Seven", "Enies Lobby", "Post-Enies Lobby",
  "Thriller Bark", "Sabaody Archipelago", "Amazon Lily", "Impel Down",
  "The Straw Hats' Adventures", "Marineford", "Post-War",
  "Return to Sabaody", "Fishman Island", "Punk Hazard", "Dressrosa",
  "Zou", "Whole Cake Island", "Reverie", "Wano", "Egghead",
];

function getLocalHubUrl() {
  const raw = process.env.NEXT_PUBLIC_ONE_PACE_HUB_URL;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export default async function OnePiecePage() {
  const localHubUrl = getLocalHubUrl();
  const arcs = FALLBACK_ARCS;

  return (
    <main className="min-h-screen bg-[#101014] px-4 py-6 text-white sm:px-8 md:px-12">
      <nav className="mx-auto mb-10 flex max-w-7xl items-center justify-between">
        <Link href="/" aria-label="Streamivio home"><StreamivioLogo className="text-xl sm:text-2xl" /></Link>
        <Link href="/" className="text-sm text-zinc-300 hover:text-white">Back to browse</Link>
      </nav>

      <section className="mx-auto max-w-7xl">
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#2b1716] via-[#17151b] to-[#101014] p-7 sm:p-12">
          <p className="text-xs font-bold uppercase tracking-[.28em] text-amber-300">One Piece · Manga-paced edition</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">ONE PACE</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
            One Pace is an independent fan-edit project that follows the manga more closely. This page provides arc navigation and links to the project's own information; Streamivio does not host or embed its video files.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={ONE_PACE_WATCH_URL} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#e50914] px-5 py-3 text-sm font-bold hover:bg-red-700">One Pace project page</a>
            <a href={ONE_PACE_RELEASES_URL} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/20 px-5 py-3 text-sm font-bold hover:bg-white/10">All releases</a>
            {localHubUrl && <a href={localHubUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-amber-300/40 px-5 py-3 text-sm font-bold text-amber-200 hover:bg-amber-300/10">Open my One Pace library</a>}
          </div>
          <p className="mt-4 text-xs leading-5 text-zinc-500">
            For viewing options and current availability, consult the project and rights holders directly.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_.8fr]">
          <section>
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">Grand Line route</p>
                <h2 className="mt-1 text-2xl font-bold">Watch by arc</h2>
              </div>
              <span className="text-xs text-zinc-500">{arcs.length} arcs</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {arcs.map((arc, index) => (
                <article key={arc} className="rounded-xl border border-white/10 bg-white/[.035] p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-bold text-amber-200">{String(index + 1).padStart(2, "0")}</span>
                    <h3 className="min-w-0 flex-1 text-sm font-semibold">{arc}</h3>
                  </div>
                  <div className="mt-3">
                    <a href={ONE_PACE_WATCH_URL} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-amber-200 hover:text-white">Open project information ↗</a>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-white/[.035] p-5">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">Project updates</p>
              <h2 className="mt-1 text-xl font-bold">Release archive</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400">See the project's own release notes and availability updates. Streamivio does not republish video links.</p>
              <a href={ONE_PACE_RELEASES_URL} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex text-sm font-bold text-amber-200 hover:text-white">Browse the release archive ↗</a>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[.035] p-5">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">Private library</p>
              <h2 className="mt-1 text-xl font-bold">Your own rights-cleared content</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400">
                If you maintain a private, rights-cleared library, open its configured service directly. Streamivio does not proxy or store video files.
              </p>
              {!localHubUrl && <p className="mt-3 text-xs text-zinc-500">A private library connection can be added with the NEXT_PUBLIC_ONE_PACE_HUB_URL environment variable once that server is running.</p>}
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
