export type GameRecord = {
  id: string;
  title: string;
  overview: string;
  year: string;
  genres: string[];
  platforms: string[];
  developer: string;
  publisher: string;
  ageRating: string;
  poster: string;
  listingUrl: string;
  playableUrl: string;
};

export const gamesCatalog: GameRecord[] = [
  {
    id: "game-2048",
    title: "2048",
    overview: "Join matching numbered tiles, combine them, and try to reach 2048. This original browser-native game is open source.",
    year: "2014",
    genres: ["Puzzle", "Strategy"],
    platforms: ["Web browser"],
    developer: "Gabriele Cirulli",
    publisher: "Gabriele Cirulli",
    ageRating: "E",
    poster: "https://play2048.co/ogImage.jpg",
    listingUrl: "https://ported2browser.org/games/2048/",
    playableUrl: "https://play2048.co/"
  }
];
