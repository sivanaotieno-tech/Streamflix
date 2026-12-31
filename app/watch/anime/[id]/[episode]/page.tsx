import AnimeWatchPlayer from "@/components/anime-watch-player";

export default async function AnimeWatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; episode: string }>;
  searchParams: Promise<{ title?: string; sub?: string; dub?: string; poster?: string }>;
}) {
  const { id, episode } = await params;
  const query = await searchParams;
  const episodeNumber = Number(episode);
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id) || !Number.isInteger(episodeNumber) || episodeNumber < 1 || episodeNumber > 10000) {
    return <main className="grid min-h-screen place-items-center bg-[#070812] text-white">Invalid anime episode.</main>;
  }
  return (
    <AnimeWatchPlayer
      id={id}
      title={(query.title || "Anime").slice(0, 160)}
      episode={episodeNumber}
      subUrl={query.sub}
      dubUrl={query.dub}
      poster={query.poster}
    />
  );
}
