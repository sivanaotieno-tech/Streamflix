import { expandedCatalog } from "./expanded-catalog";
import { editorialCatalog } from "./imdbphp-catalog";

export type CatalogTitle = {
  id: string;
  title: string;
  overview: string;
  year: string;
  rating: number;
  type: "movie" | "tv" | "anime" | "documentary" | "kids" | "reality";
  genres: string[];
  country?: string[];
  ageRating?: string;
  source: string;
  poster: string | null;
  imdbId?: string;
};

const handCuratedCatalog: CatalogTitle[] = [
  {id:"m-matrix",title:"The Matrix",overview:"A computer hacker learns that reality may be a simulation and joins a rebellion against its controllers.",year:"1999",rating:0,type:"movie",genres:["Action","Sci-Fi"],country:["United States"],ageRating:"R",source:"Streamivio Library",poster:null},
  {id:"m-inception",title:"Inception",overview:"A skilled thief who steals secrets through dreams is offered a chance to erase his past by planting an idea.",year:"2010",rating:0,type:"movie",genres:["Action","Sci-Fi","Thriller"],country:["United States","United Kingdom"],ageRating:"PG-13",source:"Streamivio Library",poster:null},
  {id:"m-interstellar",title:"Interstellar",overview:"Explorers travel beyond this galaxy to discover whether humankind can find a future among the stars.",year:"2014",rating:0,type:"movie",genres:["Adventure","Drama","Sci-Fi"],country:["United States","United Kingdom"],ageRating:"PG-13",source:"Streamivio Library",poster:null},
  {id:"m-spiderverse",title:"Spider-Man: Into the Spider-Verse",overview:"A Brooklyn teenager meets other Spider-heroes from different dimensions and discovers what being a hero means.",year:"2018",rating:0,type:"movie",genres:["Action","Animation","Adventure"],country:["United States"],ageRating:"PG",source:"Streamivio Library",poster:null},
  {id:"m-paddington",title:"Paddington 2",overview:"A kind bear tries to find the perfect gift for his aunt and becomes caught up in a mystery.",year:"2017",rating:0,type:"movie",genres:["Comedy","Family"],country:["United Kingdom","France"],ageRating:"PG",source:"Streamivio Library",poster:null},
  {id:"m-knivesout",title:"Knives Out",overview:"A detective investigates a famous novelist's death while a complicated family becomes full of suspects.",year:"2019",rating:0,type:"movie",genres:["Mystery","Comedy","Crime"],country:["United States"],ageRating:"PG-13",source:"Streamivio Library",poster:null},
  {id:"m-hiddenfigures",title:"Hidden Figures",overview:"Three brilliant Black women mathematicians help NASA make history during the space race.",year:"2016",rating:0,type:"movie",genres:["Drama","History"],country:["United States"],ageRating:"PG",source:"Streamivio Library",poster:null},
  {id:"m-coco",title:"Coco",overview:"A young musician journeys into the Land of the Dead to uncover the truth about his family's history.",year:"2017",rating:0,type:"movie",genres:["Animation","Family","Music"],country:["United States"],ageRating:"PG",source:"Streamivio Library",poster:null},
  {id:"m-jumanji",title:"Jumanji: Welcome to the Jungle",overview:"Four students are pulled into a video game where they must work together to get home.",year:"2017",rating:0,type:"movie",genres:["Adventure","Comedy","Fantasy"],country:["United States"],ageRating:"PG-13",source:"Streamivio Library",poster:null},
  {id:"m-getout",title:"Get Out",overview:"A weekend visit to meet a girlfriend's family turns into a disturbing mystery.",year:"2017",rating:0,type:"movie",genres:["Horror","Mystery","Thriller"],country:["United States"],ageRating:"R",source:"Streamivio Library",poster:null},
  {id:"m-pride",title:"Pride & Prejudice",overview:"Elizabeth Bennet navigates first impressions, family expectations and unexpected romance.",year:"2005",rating:0,type:"movie",genres:["Romance","Drama"],country:["United Kingdom","United States"],ageRating:"PG",source:"Streamivio Library",poster:null},
  {id:"m-martian",title:"The Martian",overview:"An astronaut stranded on Mars uses science, humour and determination to survive.",year:"2015",rating:0,type:"movie",genres:["Adventure","Drama","Sci-Fi"],country:["United States"],ageRating:"PG-13",source:"Streamivio Library",poster:null},
  {id:"m-queen",title:"Queen of Katwe",overview:"A Ugandan girl discovers a talent for chess and pursues a new future for herself and her family.",year:"2016",rating:0,type:"movie",genres:["Drama","Sport","Family"],country:["Uganda","United States"],ageRating:"PG",source:"Streamivio Library",poster:null},
  {id:"m-lion",title:"The Lion King",overview:"A young lion faces responsibility and finds the courage to reclaim his place in the circle of life.",year:"1994",rating:0,type:"movie",genres:["Animation","Adventure","Family"],country:["United States"],ageRating:"G",source:"Streamivio Library",poster:null},
  {id:"m-wakanda",title:"Black Panther",overview:"A new king must protect his nation while confronting a challenge to the future of Wakanda.",year:"2018",rating:0,type:"movie",genres:["Action","Adventure","Sci-Fi"],country:["United States"],ageRating:"PG-13",source:"Streamivio Library",poster:null},
  {id:"tv-loki",title:"Loki",overview:"After stealing the Tesseract, Loki is brought to the Time Variance Authority and becomes entangled in a journey through time, identity and the multiverse.",year:"2021",rating:0,type:"tv",genres:["Sci-Fi","Fantasy","Action","Drama"],country:["United States"],ageRating:"TV-14",source:"Streamivio Library",poster:null},
  {id:"tv-brooklyn99",title:"Brooklyn Nine-Nine",overview:"A talented but immature detective and his colleagues solve crimes at a New York precinct.",year:"2013",rating:0,type:"tv",genres:["Comedy","Crime"],country:["United States"],ageRating:"TV-14",source:"Streamivio Library",poster:null},
  {id:"tv-planetearth",title:"Planet Earth",overview:"A sweeping natural-history series exploring remarkable habitats and wildlife around the world.",year:"2006",rating:0,type:"documentary",genres:["Nature","Science","Documentary"],country:["United Kingdom"],ageRating:"TV-PG",source:"Streamivio Library",poster:null},
  {id:"tv-blueplanet",title:"The Blue Planet",overview:"Discover the extraordinary life, landscapes and ecosystems beneath the world's oceans.",year:"2001",rating:0,type:"documentary",genres:["Nature","Science","Documentary"],country:["United Kingdom"],ageRating:"TV-G",source:"Streamivio Library",poster:null},
  {id:"tv-sherlock",title:"Sherlock",overview:"A modern consulting detective and his flatmate solve unusual mysteries in London.",year:"2010",rating:0,type:"tv",genres:["Mystery","Crime","Drama"],country:["United Kingdom"],ageRating:"TV-14",source:"Streamivio Library",poster:null},
  {id:"tv-modernfamily",title:"Modern Family",overview:"Three connected families navigate everyday chaos, growing up and growing together.",year:"2009",rating:0,type:"tv",genres:["Comedy","Family"],country:["United States"],ageRating:"TV-PG",source:"Streamivio Library",poster:null},
  {id:"tv-doctorwho",title:"Doctor Who",overview:"A time-travelling adventurer explores space and time with a succession of human companions.",year:"2005",rating:0,type:"tv",genres:["Sci-Fi","Adventure","Drama"],country:["United Kingdom"],ageRating:"TV-PG",source:"Streamivio Library",poster:null},
  {id:"tv-cosmos",title:"Cosmos",overview:"A science series exploring the universe, the history of discovery and humanity's place in space.",year:"2014",rating:0,type:"documentary",genres:["Science","Space","Documentary"],country:["United States"],ageRating:"TV-PG",source:"Streamivio Library",poster:null},
  {id:"tv-greatbritish",title:"The Great British Bake Off",overview:"Bakers compete in friendly challenges that test their creativity, skill and nerve.",year:"2010",rating:0,type:"reality",genres:["Reality","Cooking","Competition"],country:["United Kingdom"],ageRating:"TV-PG",source:"Streamivio Library",poster:null},
  {id:"tv-amazingrace",title:"The Amazing Race",overview:"Teams race across countries, solving clues and completing challenges on a global adventure.",year:"2001",rating:0,type:"reality",genres:["Reality","Travel","Competition"],country:["United States"],ageRating:"TV-PG",source:"Streamivio Library",poster:null},
  {id:"kids-bluey",title:"Bluey",overview:"A playful blue heeler pup turns everyday family life into imaginative adventures.",year:"2018",rating:0,type:"kids",genres:["Family","Animation","Comedy"],country:["Australia","United Kingdom"],ageRating:"TV-Y",source:"Streamivio Library",poster:null},
  {id:"kids-avatar",title:"Avatar: The Last Airbender",overview:"A young airbender travels with friends to master the elements and bring balance to the world.",year:"2005",rating:0,type:"kids",genres:["Animation","Adventure","Fantasy"],country:["United States"],ageRating:"TV-Y7",source:"Streamivio Library",poster:null},
  {id:"kids-phineas",title:"Phineas and Ferb",overview:"Two inventive stepbrothers make each summer day an outrageous project while their sister tries to expose them.",year:"2007",rating:0,type:"kids",genres:["Animation","Comedy","Family"],country:["United States"],ageRating:"TV-G",source:"Streamivio Library",poster:null},
  {id:"a-onepiece",title:"One Piece",overview:"Monkey D. Luffy and his crew sail across dangerous seas in search of the legendary treasure known as One Piece.",year:"1999",rating:0,type:"anime",genres:["Anime","Adventure","Action","Comedy"],country:["Japan"],ageRating:"TV-14",source:"Streamivio Library",poster:null},
  {id:"a-naruto",title:"Naruto",overview:"A determined young ninja seeks recognition and dreams of becoming the leader of his village.",year:"2002",rating:0,type:"anime",genres:["Anime","Action","Adventure"],country:["Japan"],ageRating:"TV-14",source:"Streamivio Library",poster:null},
  {id:"a-fullmetal",title:"Fullmetal Alchemist: Brotherhood",overview:"Two brothers search for the Philosopher's Stone after an alchemical experiment changes their lives.",year:"2009",rating:0,type:"anime",genres:["Anime","Adventure","Drama","Fantasy"],country:["Japan"],ageRating:"TV-14",source:"Streamivio Library",poster:null},
  {id:"a-haikyuu",title:"Haikyu!!",overview:"A short but determined volleyball player works to become a great athlete with his high-school team.",year:"2014",rating:0,type:"anime",genres:["Anime","Sport","Comedy"],country:["Japan"],ageRating:"TV-14",source:"Streamivio Library",poster:null},
  {id:"a-spyfamily",title:"Spy x Family",overview:"A spy, an assassin and a telepath form a pretend family while hiding their secrets from one another.",year:"2022",rating:0,type:"anime",genres:["Anime","Comedy","Action","Family"],country:["Japan"],ageRating:"TV-14",source:"Streamivio Library",poster:null},
  {id:"a-demon",title:"Demon Slayer",overview:"A young swordsman joins a dangerous fight against demons while seeking a cure for his sister.",year:"2019",rating:0,type:"anime",genres:["Anime","Action","Fantasy"],country:["Japan"],ageRating:"TV-14",source:"Streamivio Library",poster:"https://api.streamx.qzz.io/img/poster/large/tt9335498/img"}
 ];


const catalogKey = (item: CatalogTitle) => `${item.title.trim().toLowerCase()}::${item.year}`;

const POSTER_IMDB_IDS: Record<string, string> = {
  "the matrix":"tt0133093","inception":"tt1375666","interstellar":"tt0816692",
  "spider-man: into the spider-verse":"tt4633694","paddington 2":"tt4468740","knives out":"tt8946378",
  "hidden figures":"tt4846340","coco":"tt2380307","jumanji: welcome to the jungle":"tt2283362",
  "get out":"tt5052448","pride & prejudice":"tt0414387","the martian":"tt3659388",
  "queen of katwe":"tt4341582","the lion king":"tt0110357","black panther":"tt1825683",
  "loki":"tt9140554","brooklyn nine-nine":"tt2467372","sherlock":"tt1475582",
  "modern family":"tt1442437","doctor who":"tt0436992","bluey":"tt7678620",
  "avatar: the last airbender":"tt0417299","phineas and ferb":"tt0852863",
  "one piece":"tt0388629","one piece::2023":"tt11737520","one piece::1999":"tt0388629","naruto":"tt0409591","fullmetal alchemist: brotherhood":"tt1355642",
  "haikyu!!":"tt3398540","spy x family":"tt13706018","demon slayer":"tt9335498",
  "stranger things":"tt4574334","the last of us":"tt3581920","the boys":"tt1190634",
  "house of the dragon":"tt11198330","the mandalorian":"tt8111088","andor":"tt9253284",
  "the witcher":"tt5180504","peaky blinders":"tt2442560","breaking bad":"tt0903747",
  "better call saul":"tt3032476","game of thrones":"tt0944947","suits":"tt1632701",
  "the office":"tt0386676","severance":"tt11280740","fallout":"tt12637874",
  "wednesday":"tt13443470","chernobyl":"tt7366338","daredevil":"tt3322312",
  "jujutsu kaisen":"tt12343534","attack on titan":"tt2560140","my hero academia":"tt5626028",
  "chainsaw man":"tt13616990","vinland saga":"tt10233448","frieren: beyond journey's end":"tt22248376",
  "death note":"tt0877057","dragon ball z":"tt0214341","mob psycho 100":"tt5897304",
  "blue lock":"tt15222032","solo leveling":"tt21209876","naruto: shippuden":"tt0988824",
  "bleach":"tt0434665","arcane":"tt11126994","the amazing race":"tt0285335",
  "the great british bake off":"tt1877368","planet earth":"tt0795176","the blue planet":"tt0296310"
};

const posterForImdb = (id: string) => `https://api.streamx.qzz.io/img/poster/large/${id}/img`;


const POSTER_IMDB_IDS: Record<string, string> = {
  "the matrix":"tt0133093","inception":"tt1375666","interstellar":"tt0816692",
  "spider-man: into the spider-verse":"tt4633694","paddington 2":"tt4468740","knives out":"tt8946378",
  "hidden figures":"tt4846340","coco":"tt2380307","jumanji: welcome to the jungle":"tt2283362",
  "get out":"tt5052448","pride & prejudice":"tt0414387","the martian":"tt3659388",
  "queen of katwe":"tt4341582","the lion king":"tt0110357","black panther":"tt1825683",
  "loki":"tt9140554","brooklyn nine-nine":"tt2467372","sherlock":"tt1475582",
  "modern family":"tt1442437","doctor who":"tt0436992","bluey":"tt7678620",
  "avatar: the last airbender":"tt0417299","phineas and ferb":"tt0852863",
  "one piece":"tt0388629","naruto":"tt0409591","fullmetal alchemist: brotherhood":"tt1355642",
  "haikyu!!":"tt3398540","spy x family":"tt13706018","demon slayer":"tt9335498",
  "stranger things":"tt4574334","the last of us":"tt3581920","the boys":"tt1190634",
  "house of the dragon":"tt11198330","the mandalorian":"tt8111088","andor":"tt9253284",
  "the witcher":"tt5180504","peaky blinders":"tt2442560","breaking bad":"tt0903747",
  "better call saul":"tt3032476","game of thrones":"tt0944947","suits":"tt1632701",
  "the office":"tt0386676","severance":"tt11280740","fallout":"tt12637874",
  "wednesday":"tt13443470","chernobyl":"tt7366338","daredevil":"tt3322312",
  "jujutsu kaisen":"tt12343534","attack on titan":"tt2560140","my hero academia":"tt5626028",
  "chainsaw man":"tt13616990","vinland saga":"tt10233448","frieren: beyond journey's end":"tt22248376",
  "death note":"tt0877057","dragon ball z":"tt0214341","mob psycho 100":"tt5897304",
  "blue lock":"tt15222032","solo leveling":"tt21209876","naruto: shippuden":"tt0988824",
  "bleach":"tt0434665","arcane":"tt11126994","the amazing race":"tt0285335",
  "the great british bake off":"tt1877368","planet earth":"tt0795176","the blue planet":"tt0296310"
};

const posterForImdb = (id: string) => `https://api.streamx.qzz.io/img/poster/large/${id}/img`;

const mergedCatalog = new Map<string, CatalogTitle>();
for (const item of [...handCuratedCatalog, ...expandedCatalog, ...editorialCatalog]) {
  const key = catalogKey(item);
  const previous = mergedCatalog.get(key);
  mergedCatalog.set(key, previous ? {
    ...item,
    ...previous,
    overview: previous.overview || item.overview,
    genres: previous.genres?.length ? previous.genres : item.genres,
    imdbId: previous.imdbId || item.imdbId,
    poster: previous.poster || item.poster,
  } : item);
}
const mergedCatalog = new Map<string, CatalogTitle>();
for (const item of [...handCuratedCatalog, ...expandedCatalog, ...editorialCatalog]) {
  const key = catalogKey(item);
  const previous = mergedCatalog.get(key);
  mergedCatalog.set(key, previous ? {
    ...item,
    ...previous,
    overview: previous.overview || item.overview,
    genres: previous.genres?.length ? previous.genres : item.genres,
    imdbId: previous.imdbId || item.imdbId,
    poster: previous.poster || item.poster,
  } : item);
}
const curatedCatalog = Array.from(mergedCatalog.values()).map((item) => {
  const posterKey = `${item.title.trim().toLowerCase()}::${item.year}`;
  const imdbId = item.imdbId || POSTER_IMDB_IDS[posterKey] || POSTER_IMDB_IDS[item.title.trim().toLowerCase()];
  return { ...item, imdbId, poster: item.poster || (imdbId ? posterForImdb(imdbId) : null) };
});

export const catalog: CatalogTitle[] = curatedCatalog;
