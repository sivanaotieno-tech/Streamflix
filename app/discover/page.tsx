"use client";

import { useState } from "react";
import { CatalogPosterImage } from "@/components/catalog-poster-image";

const groups = {
  "Marvel collection": ["Marvel Cinematic Universe", "X-Men movies", "MCU chronological timeline", "Marvel television"],
  "Blockbusters & franchises": ["Marvel Cinematic Universe", "DC", "Fast & Furious", "Mission: Impossible", "John Wick", "Transformers", "Jurassic Park", "Avatar", "Star Wars", "Planet of the Apes", "The Hunger Games", "Harry Potter", "The Lord of the Rings", "The Hobbit", "Pirates of the Caribbean", "James Bond", "Indiana Jones", "The Matrix", "Rocky", "Creed", "Terminator", "Alien", "Predator", "Godzilla", "King Kong"],
  "Animation & family": ["Pixar", "Disney Animation", "DreamWorks Animation", "Illumination", "The LEGO Movies", "Shrek", "How to Train Your Dragon", "Kung Fu Panda", "Toy Story", "Frozen", "Moana", "Zootopia", "Inside Out", "The Wild Robot", "Spider-Verse", "Despicable Me", "SpongeBob"],
  Horror: ["The Conjuring Universe", "Insidious", "Saw", "Scream", "Halloween", "Friday the 13th", "A Nightmare on Elm Street", "Final Destination", "Evil Dead", "It", "The Exorcist", "Hereditary", "M3GAN", "Quiet Place", "Resident Evil"],
  "TV & drama": ["Breaking Bad", "Better Call Saul", "The Last of Us", "The Boys", "Gen V", "Invincible", "Stranger Things", "Wednesday", "Fallout", "The Walking Dead", "Sherlock", "Suits", "Prison Break", "Lost", "House", "Dexter", "The Sopranos", "The Wire", "Succession", "Severance", "Black Mirror", "The Bear", "Cobra Kai", "The Office", "Brooklyn Nine-Nine", "Friends", "Modern Family", "Doctor Who"],
  Anime: ["One Piece", "Naruto", "Naruto Shippuden", "Boruto", "Bleach", "Dragon Ball", "Dragon Ball Z", "Dragon Ball Super", "Jujutsu Kaisen", "Demon Slayer", "Attack on Titan", "My Hero Academia", "Chainsaw Man", "Spy x Family", "Frieren", "Hunter x Hunter", "Fullmetal Alchemist: Brotherhood", "Death Note", "Solo Leveling", "Mob Psycho 100", "One Punch Man", "Vinland Saga", "Haikyuu!!", "Blue Lock", "Pokémon", "Sailor Moon", "JoJo's Bizarre Adventure"],
  "International & documentaries": ["Korean dramas", "Chinese dramas", "Indian cinema", "African cinema", "European cinema", "Latin American cinema", "Documentaries", "Nature", "Science", "History", "True crime", "Reality TV", "Stand-up comedy", "Concert films", "Short films", "Classic cinema", "Cult films", "Award winners", "Indie films"],
};

type DiscoverResult = {
  id?: string | number;
  title?: string;
  name?: string;
  originalTitle?: string;
  year?: string | number;
  releaseYear?: string | number;
  releaseDate?: string;
  poster?: string | null;
  poster_url?: string | null;
  image?: string | null;
  primaryImage?: string | null;
  posterUrl?: string | null;
  imdbId?: string;
  imdb_id?: string;
  imdbID?: string;
  type?: string;
  media_type?: string;
};

const marvelTitles = ["Iron Man", "The Incredible Hulk", "Iron Man 2", "Thor", "Captain America: The First Avenger", "The Avengers", "Iron Man 3", "Thor: The Dark World", "Captain America: The Winter Soldier", "Guardians of the Galaxy", "Avengers: Age of Ultron", "Ant-Man", "Captain America: Civil War", "Doctor Strange", "Guardians of the Galaxy Vol. 2", "Spider-Man: Homecoming", "Thor: Ragnarok", "Black Panther", "Avengers: Infinity War", "Ant-Man and the Wasp", "Captain Marvel", "Avengers: Endgame", "Spider-Man: Far From Home", "Black Widow", "Shang-Chi and the Legend of the Ten Rings", "Eternals", "Spider-Man: No Way Home", "Doctor Strange in the Multiverse of Madness", "Thor: Love and Thunder", "Black Panther: Wakanda Forever", "Ant-Man and the Wasp: Quantumania", "Guardians of the Galaxy Vol. 3", "The Marvels", "Deadpool & Wolverine", "Captain America: Brave New World", "Thunderbolts*", "The Fantastic Four: First Steps", "Spider-Man: Brand New Day", "Avengers: Doomsday", "X-Men", "X2", "X-Men: The Last Stand", "X-Men Origins: Wolverine", "X-Men: First Class", "The Wolverine", "X-Men: Days of Future Past", "Deadpool", "X-Men: Apocalypse", "Logan", "Deadpool 2", "Dark Phoenix", "The New Mutants"];

export default function DiscoverExpansion() {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"movie" | "tv">("movie");
  const [results, setResults] = useState<DiscoverResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function searchTitle(term: string, searchKind: "movie" | "tv" = kind) {
    setBusy(true);
    setError("");
    try {
      const scope = searchKind === "movie" ? "movies" : "tv";
      const response = await fetch(
        "/api/search?q=" + encodeURIComponent(term) + "&scope=" + scope + "&limit=60",
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "Search service unavailable right now.");
      }
      const found: DiscoverResult[] = Array.isArray(data.results) ? data.results : [];
      setResults(found);
      if (found.length === 0) setError("No matches in the Streamivio editorial catalogue yet.");
    } catch (cause) {
      console.error("Streamivio discover search failed", cause);
      setResults([]);
      setError(cause instanceof Error ? cause.message : "Search service unavailable right now.");
    } finally {
      setBusy(false);
    }
  }

  function search() {
    if (query.trim().length >= 2) void searchTitle(query.trim());
  }

  return (
    <main className="min-h-screen px-5 py-8 text-white md:px-10">
      <header className="mb-8">
        <a href="/" className="text-sm text-zinc-400 hover:text-white">← Streamivio</a>
        <h1 className="mt-3 text-4xl font-black tracking-tight">Discover <span className="text-purple-400">more</span></h1>
        <p className="mt-2 text-zinc-400">Explore franchises, genres, international cinema and more — then search the catalogue.</p>
      </header>

      <section className="mb-8 rounded-2xl border border-purple-500/20 bg-gradient-to-r from-purple-950 via-black to-indigo-950 p-5 md:p-8">
        <div className="text-4xl font-black text-purple-300">MARVEL</div>
        <h2 className="mt-2 text-2xl font-black">MCU + X-Men collection</h2>
        <p className="mt-2 text-sm text-zinc-300">Explore the complete MCU movie list and X-Men cinematic films.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {marvelTitles.map((title) => (
            <button
              key={title}
              onClick={() => {
                setQuery(title);
                setKind("movie");
                void searchTitle(title, "movie");
              }}
              className="rounded-full border border-white/15 bg-black/30 px-3 py-2 text-xs font-semibold hover:border-purple-400"
            >
              {title}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => {
              setQuery("Marvel Cinematic Universe");
              setKind("movie");
              void searchTitle("Marvel Cinematic Universe", "movie");
            }}
            className="rounded-full bg-purple-700 px-4 py-2 text-sm font-bold"
          >
            Explore MCU
          </button>
          <button
            onClick={() => {
              setQuery("X-Men");
              setKind("movie");
              void searchTitle("X-Men", "movie");
            }}
            className="rounded-full border border-white/20 px-4 py-2 text-sm font-bold"
          >
            Explore X-Men
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[.04] p-4 md:p-6">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setKind("movie")}
            aria-pressed={kind === "movie"}
            className={kind === "movie" ? "rounded-full bg-purple-700 px-4 py-2" : "rounded-full border border-white/15 px-4 py-2"}
          >
            Movies
          </button>
          <button
            onClick={() => setKind("tv")}
            aria-pressed={kind === "tv"}
            className={kind === "tv" ? "rounded-full bg-purple-700 px-4 py-2" : "rounded-full border border-white/15 px-4 py-2"}
          >
            TV Shows
          </button>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") search();
            }}
            placeholder="Search titles…"
            className="min-w-[220px] flex-1 rounded-full border border-white/15 bg-black px-4 py-2"
          />
          <button onClick={search} disabled={busy} className="rounded-full bg-white px-5 py-2 font-bold text-black disabled:opacity-60">
            {busy ? "Searching…" : "Search"}
          </button>
        </div>
        {error && <p role="status" className="mt-3 text-sm text-amber-300">{error}</p>}

        {results.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {results.slice(0, 30).map((item, index) => {
              const title = String(item.title || item.name || item.originalTitle || "Untitled");
              const year = String(item.year || item.releaseYear || item.releaseDate?.slice(0, 4) || "");
              const type = String(item.type || item.media_type || kind);
              const imdbId = String(item.imdbId || item.imdb_id || item.imdbID || "");
              const image = item.poster || item.poster_url || item.image || item.primaryImage || item.posterUrl || null;
              const href = imdbId
                ? "https://www.imdb.com/title/" + encodeURIComponent(imdbId) + "/"
                : "https://www.imdb.com/find/?q=" + encodeURIComponent(title);

              return (
                <article
                  key={item.id || imdbId || title + index}
                  className="group overflow-hidden rounded-xl border border-white/10 bg-black/40 transition hover:border-purple-400/60 hover:bg-white/[.06]"
                >
                  <a href={href} target="_blank" rel="noreferrer" className="block">
                    <div className="relative aspect-[2/3] overflow-hidden bg-zinc-900">
                      <CatalogPosterImage
                        title={title}
                        year={year}
                        type={type}
                        imdbId={imdbId}
                        poster={image}
                        className="h-full w-full"
                        imageClassName="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent p-3">
                        <p className="font-semibold">{title}</p>
                        <p className="text-xs text-zinc-300">{year}</p>
                      </div>
                    </div>
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {Object.entries(groups).map(([heading, titles]) => (
        <section key={heading} className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{heading}</h2>
          <div className="flex flex-wrap gap-2">
            {titles.map((title) => (
              <button
                key={title}
                onClick={() => {
                  setQuery(title);
                  void searchTitle(title);
                }}
                className="rounded-full border border-white/10 bg-white/[.04] px-3 py-2 text-sm hover:border-purple-400 hover:bg-purple-500/10"
              >
                {title}
              </button>
            ))}
          </div>
        </section>
      ))}

      <section className="mt-12 rounded-2xl bg-gradient-to-r from-purple-950 to-zinc-900 p-6">
        <h2 className="text-2xl font-bold">Play something</h2>
        <p className="mt-2 text-zinc-300">Browse Streamivio’s browser game directory.</p>
        <a href="/games" className="mt-4 inline-block rounded-full bg-white px-5 py-2 font-bold text-black">Open Games ↗</a>
      </section>
    </main>
  );
}
