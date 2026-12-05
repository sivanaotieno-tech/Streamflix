import { gamesCatalog } from "../data/games";

export default function GamesPage() {
  return (
    <main className="min-h-screen bg-[#09090b] px-5 py-8 text-white md:px-10">
      <a href="/" className="text-sm text-zinc-400">← Streamivio</a>
      <header className="mb-8 mt-4">
        <p className="font-semibold uppercase tracking-[.25em] text-purple-400">Browser games</p>
        <h1 className="mt-2 text-4xl font-black">Games</h1>
        <p className="mt-3 max-w-2xl text-zinc-400">
          This collection only includes titles listed by Ported 2 Browser. Play opens the publisher&apos;s browser game directly.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        {gamesCatalog.map((game) => (
          <article key={game.id} className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
            <img
              src={game.poster}
              alt={`${game.title} poster`}
              className="aspect-video w-full bg-black object-cover"
              loading="lazy"
            />
            <div className="space-y-4 p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-purple-300">
                  {game.year} · {game.genres.join(" · ")}
                </p>
                <h2 className="mt-2 text-2xl font-bold">{game.title}</h2>
                <p className="mt-2 text-sm text-zinc-300">{game.overview}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={game.playableUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold hover:bg-purple-500"
                >
                  Play in browser ↗
                </a>
                <a
                  href={game.listingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/10"
                >
                  Ported 2 Browser listing ↗
                </a>
              </div>
              <p className="text-xs text-zinc-500">
                The game publisher restricts iframe embedding, so it opens on its official playable site instead.
              </p>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
