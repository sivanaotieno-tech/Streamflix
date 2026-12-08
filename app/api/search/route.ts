import {NextRequest,NextResponse} from "next/server";
import {catalog} from "../../data/catalog";
import {gamesCatalog} from "../../data/games";

const SCOPES=["all","movies","anime","tv","documentaries","kids","reality","games"] as const;
type Scope=(typeof SCOPES)[number];
type SearchRecord=Record<string,any>;

const fold=(value:unknown)=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const compact=(value:unknown)=>fold(value).replace(/\s+/g,"");
const words=(value:unknown)=>fold(value).split(/\s+/).filter(Boolean);

const FAMILY_RATINGS=new Set(["G","PG","TV-Y","TV-Y7","TV-G","TV-PG"]);
function normalizedAgeRating(item:SearchRecord){
  const raw=item.ageRating??item.age_rating??item.contentRating??item.content_rating??item.certification??item.rated??item.mpaa??"";
  return String(raw).trim().toUpperCase().replace(/^RATED\\s+/,"").replace(/^US\\s*:\\s*/,"").replace(/\\s+/g,"").replace(/-(?:D|L|S|V|FV)$/,"");
}
function isFamilyRated(item:SearchRecord){
  return FAMILY_RATINGS.has(normalizedAgeRating(item));
}
function matchesScope(item:SearchRecord,scope:Scope){
  const type=String(item.type||item.media_type||"").toLowerCase();
  if(scope==="all")return true;
  if(scope==="movies")return type==="movie";
  if(scope==="tv")return ["tv","tvshow","tv show","tvseries","series"].includes(type);
  if(scope==="anime")return type==="anime";
  if(scope==="documentaries")return ["documentary","documentaries"].includes(type);
  if(scope==="kids")return type==="kids"||isFamilyRated(item);
  if(scope==="games")return type==="game";
  return type==="reality";
}

function levenshtein(left:string,right:string,limit:number){
  if(left===right)return 0;
  if(Math.abs(left.length-right.length)>limit)return limit+1;
  const previous=Array.from({length:right.length+1},(_,i)=>i);
  for(let i=1;i<=left.length;i++){
    const current=[i];
    for(let j=1;j<=right.length;j++){
      current[j]=Math.min(current[j-1]+1,previous[j]+1,previous[j-1]+(left[i-1]===right[j-1]?0:1));
    }
    for(let j=0;j<current.length;j++)previous[j]=current[j];
  }
  return previous[right.length]<=limit?previous[right.length]:limit+1;
}

function wordScore(queryWord:string,candidates:string[]){
  let best=0;
  for(const candidate of candidates){
    if(candidate===queryWord)best=Math.max(best,50);
    else if(queryWord.length>=3&&candidate.startsWith(queryWord))best=Math.max(best,32);
    else if(queryWord.length>=4&&candidate.length>=4&&(candidate.includes(queryWord)||queryWord.includes(candidate)))best=Math.max(best,18);
    else if(queryWord.length>=4){
      const allowance=queryWord.length<=7?1:2;
      if(levenshtein(queryWord,candidate,allowance)<=allowance)best=Math.max(best,14);
    }
  }
  return best;
}

function scoreResult(item:SearchRecord,query:string){
  const foldedQuery=fold(query);
  const compactQuery=compact(query);
  const title=String(item.title||item.name||"");
  const compactTitle=compact(title);
  const titleCandidates=[title,item.original_title,...(Array.isArray(item.alternate_titles)?item.alternate_titles:[])].filter(Boolean).map(words);
  const titleFlat=titleCandidates.map(list=>list.join(" "));
  const metadata=[
    item.overview,item.description,item.type,item.year,item.ageRating,item.contentRating,item.age_rating,
    ...(Array.isArray(item.genres)?item.genres:[]),
    ...(Array.isArray(item.keywords)?item.keywords:[]),
    ...(Array.isArray(item.country)?item.country:[]),
    ...(Array.isArray(item.cast)?item.cast:[]),
    ...(Array.isArray(item.directors)?item.directors:[]),
    ...(Array.isArray(item.platforms)?item.platforms:[]),
    item.developer,item.publisher
  ].filter(Boolean).map(words);
  let score=0;
  if(compactQuery===compactTitle)score+=12000;
  else if(compactTitle.startsWith(compactQuery))score+=8500;
  else if(compactTitle.includes(compactQuery))score+=6500;
  else if(fold(title).includes(foldedQuery))score+=5500;
  if(titleFlat.slice(1).some(value=>value.includes(foldedQuery)))score+=4000;
  if(metadata.some(value=>value.join(" ").includes(foldedQuery)))score+=250;

  const queryWords=words(query).filter(word=>!["a","an","and","for","in","of","or","the","to","with"].includes(word));
  let matched=0;
  for(const queryWord of (queryWords.length?queryWords:words(query))){
    const titleMatch=Math.max(0,...titleCandidates.map(candidates=>wordScore(queryWord,candidates)));
    const metadataMatch=Math.max(0,...metadata.map(candidates=>wordScore(queryWord,candidates)));
    if(titleMatch){score+=titleMatch+45;matched++;}
    else if(metadataMatch){score+=Math.max(5,metadataMatch/2);matched++;}
  }
  if(queryWords.length)score+=Math.round(100*matched/queryWords.length);
  return score;
}

function numberOrUndefined(value:unknown):number|undefined{
  if(typeof value==="number"&&Number.isFinite(value))return value;
  if(typeof value==="string"){
    const n=Number.parseFloat(value.trim());
    if(Number.isFinite(n))return n;
  }
  return undefined;
}

function textList(value:unknown):string[]{
  if(Array.isArray(value))return value.map(String).map(s=>s.trim()).filter(Boolean);
  if(typeof value==="string"&&value.trim())return value.split(/[,|]/).map(s=>s.trim()).filter(Boolean);
  return [];
}

function dedupeMediaResults(items:SearchRecord[]){
  const seen=new Set<string>();
  return items.filter(item=>{
    const imdbId=String(item.imdb_id||item.imdbId||item.imdbID||"").trim().toLowerCase();
    const title=compact(item.title||item.name);
    if(!title&&!imdbId)return true;
    const type=String(item.type||item.media_type||"").trim().toLowerCase();
    const normalizedType=["tvshow","tv show","tvseries","series"].includes(type)?"tv":type;
    const year=String(item.year||item.releaseYear||"").match(/\d{4}/)?.[0]||"";
    const keys:string[]=[];
    if(imdbId)keys.push("imdb:"+imdbId);
    if(title)keys.push("title:"+[normalizedType,title,year].join(":"));
    if(keys.some(key=>seen.has(key)))return false;
    keys.forEach(key=>seen.add(key));
    return true;
  });
}

function mergeLibraryMetadata(libraryRows:SearchRecord[], metadataRows:SearchRecord[]){
  const merged=[...libraryRows];
  for(const metadata of metadataRows){
    const metadataId=String(metadata.imdb_id||metadata.imdbId||"").toLowerCase();
    const metadataTitle=compact(metadata.title||metadata.name);
    const metadataType=String(metadata.type||"").toLowerCase();
    const matchIndex=merged.findIndex(row=>{
      const rowId=String(row.imdb_id||row.imdbId||"").toLowerCase();
      if(metadataId&&rowId===metadataId)return true;
      const rowType=String(row.type||row.media_type||"").toLowerCase();
      return rowType===metadataType&&compact(row.title||row.name)===metadataTitle;
    });

    if(matchIndex<0){
      merged.push({...metadata,source:"Streamivio Library"});
      continue;
    }

    const local=merged[matchIndex];
    const localRating=numberOrUndefined(local.rating);
    merged[matchIndex]={
      ...metadata,
      ...local,
      overview:local.overview||metadata.overview||"",
      description:local.description||metadata.description||metadata.overview||"",
      poster:local.poster||local.poster_url||metadata.poster||metadata.poster_url||null,
      poster_url:local.poster_url||local.poster||metadata.poster_url||metadata.poster||null,
      backdrop:local.backdrop||metadata.backdrop||null,
      background:local.background||metadata.background||metadata.backdrop||null,
      year:local.year||metadata.year||"",
      rating:localRating&&localRating>0?localRating:numberOrUndefined(metadata.rating)||0,
      genres:textList(local.genres).length?local.genres:metadata.genres||[],
      imdb_id:local.imdb_id||metadata.imdb_id||metadata.imdbId||null,
      imdbId:local.imdbId||metadata.imdbId||metadata.imdb_id||null,
      source:"Streamivio Library",
    };
  }
  return merged;
}

function countryMatches(item:SearchRecord,query:string){
  const wanted=compact(query);
  const usAliases=["us","usa","unitedstates","unitedstatesofamerica"];
  const ukAliases=["uk","unitedkingdom","greatbritain","britain"];
  const aliases:Record<string,string[]>={
    us:usAliases,usa:usAliases,unitedstates:usAliases,unitedstatesofamerica:usAliases,
    uk:ukAliases,unitedkingdom:ukAliases,greatbritain:ukAliases,britain:ukAliases,
  };
  const accepted=aliases[wanted]||[wanted];
  return textList(item.country).some(country=>{
    const value=compact(country);
    return accepted.includes(value)||accepted.some(alias=>alias.length>=4&&value.startsWith(alias));
  });
}

export async function GET(request:NextRequest){
  const params=request.nextUrl.searchParams;
  const rawQuery=(params.get("q")||"").trim().replace(/\s+/g," ");
  const rawScope=params.get("scope")||"all";
  const popular=params.get("popular")==="1";
  const genre=compact(params.get("genre")||"");
  const country=(params.get("country")||"").trim();
  const year=(params.get("year")||"").trim();
  const ageRating=(params.get("age_rating")||"").trim().toLocaleLowerCase();
  const sortParam=(params.get("sort")||"").trim().toLocaleLowerCase();
  const allowedSorts=["relevance","rating","year","title"];
  const sort=allowedSorts.includes(sortParam)?sortParam:(rawQuery&&!popular?"relevance":"rating");
  const requestedLimit=Number(params.get("limit")||60);
  const limit=Number.isFinite(requestedLimit)?Math.min(100,Math.max(1,Math.floor(requestedLimit))):60;
  const requestedOffset=Number(params.get("offset")||0);
  const offset=Number.isFinite(requestedOffset)?Math.min(100000,Math.max(0,Math.floor(requestedOffset))):0;

  if(!SCOPES.includes(rawScope as Scope))return NextResponse.json({error:"Choose a supported search category."},{status:400});
  if(!popular&&(rawQuery.length<2||rawQuery.length>100))return NextResponse.json({
    error:"Enter at least 2 characters (up to 100) to search.",
    message:"Try a title, actor, genre, plot keyword, year, or game platform."
  },{status:400});
  if(year&&(!/^[0-9]{4}$/.test(year)||Number(year)<1888||Number(year)>2200))return NextResponse.json({error:"Enter a valid four-digit release year."},{status:400});

  const scope=rawScope as Scope;
  let mediaResults:SearchRecord[]=[];
  const catalogDatabase="streamivio-editorial";
  const unavailable:string[]=[];
  const sources:string[]=[];

  if(scope!=="games"){
    mediaResults=catalog.filter(item=>matchesScope(item as SearchRecord,scope)).map(item=>({
      ...item,name:item.title,poster_url:(item as any).poster||null,
      contentRating:(item as any).ageRating||null,playback_available:false
    }));
  }

  const metadataApiBase=(process.env.STREAMIVIO_API_URL||process.env.NEXT_PUBLIC_STREAMIVIO_API_URL||"https://api.streamx.qzz.io").replace(/\/+$/, "");
  if(rawQuery&&!popular&&scope!=="games"&&metadataApiBase&&process.env.STREAMIVIO_METADATA_SEARCH_ENABLED!=="false"){
    const kinds=scope==="movies"?["movie"]:scope==="tv"?["series"]:scope==="anime"?["anime"]:scope==="kids"?["movie","series","anime"]:scope==="all"?["movie","series","anime"]:[];
    const metadataBatches=await Promise.all(kinds.map(async kind=>{
      try{
        const endpoint=new URL(kind==="anime"?"/anime/search":"/search",metadataApiBase);
        endpoint.searchParams.set("q",rawQuery);
        if(kind!=="anime"){
          endpoint.searchParams.set("type",kind==="movie"?"movie":"series");
          endpoint.searchParams.set("skip",String(offset));
        }
        const response=await fetch(endpoint,{cache:"no-store",signal:AbortSignal.timeout(8000)});
        if(!response.ok)throw new Error("Library metadata request failed with HTTP "+response.status);
        const payload=await response.json();
        const values=Array.isArray(payload)?payload:Array.isArray(payload.results)?payload.results:Array.isArray(payload.metas)?payload.metas:Array.isArray(payload.data)?payload.data:Array.isArray(payload.items)?payload.items:[];
        return values.map((entry:SearchRecord)=>{
          const title=String(entry.title||entry.name||entry.titleText||"").trim();
          const images=entry.images||{};
          const poster=entry.poster_url||entry.poster||images.poster?.medium||images.poster?.large||entry.image||null;
          const rawId=String(entry.imdb_id||entry.imdbId||entry.imdbID||entry.id||"");
          const rowType=kind==="movie"?"movie":kind==="anime"?"anime":"tv";
          const imdbId=String(entry.imdb_id||entry.imdbId||entry.imdbID||(/^tt\d+$/i.test(rawId)?rawId:""))||null;
          const tmdbId=entry.tmdb_id??entry.tmdbId??entry.tmdbID??null;
          return {
            ...entry,id:rawId||title,title,name:title,
            overview:entry.overview||entry.description||entry.plot||"",
            description:entry.description||entry.overview||entry.plot||"",
            poster,poster_url:poster,year:entry.year||entry.releaseYear||"",
            rating:numberOrUndefined(entry.rating??entry.imdbRating),
            ageRating:entry.ageRating??entry.age_rating??entry.contentRating??entry.content_rating??entry.certification??entry.rated??entry.mpaa??null,
            age_rating:entry.age_rating??entry.ageRating??entry.content_rating??entry.contentRating??entry.certification??entry.rated??entry.mpaa??null,
            contentRating:entry.contentRating??entry.content_rating??entry.ageRating??entry.age_rating??entry.certification??entry.rated??entry.mpaa??null,
            genres:textList(entry.genres),type:rowType,imdb_id:imdbId,imdbId,
            tmdb_id:tmdbId,tmdbId,source:"Streamivio Library",playback_available:false
          };
        }).filter((entry:SearchRecord)=>entry.title);
      }catch(error){
        unavailable.push("Streamivio Library "+kind+" metadata");
        console.error("Streamivio library metadata lookup failed:",error);
        return [];
      }
    }));
    mediaResults=mergeLibraryMetadata(mediaResults,metadataBatches.flat());
  }

  mediaResults=dedupeMediaResults(mediaResults);

  let gameResults:SearchRecord[]=[];
  if(scope==="all"||scope==="games"){
    gameResults=gamesCatalog.map(game=>({
      id:game.id,title:game.title,name:game.title,overview:game.overview,description:game.overview,
      year:game.year,genres:game.genres,platforms:game.platforms,developer:game.developer,
      publisher:game.publisher,contentRating:game.ageRating,ageRating:game.ageRating,
      poster:game.poster,url:game.playableUrl,listingUrl:game.listingUrl,source:"Ported 2 Browser",type:"game"
    }));
  }

  let combined=[...mediaResults,...gameResults];
  if(!popular){
    // Score each record once. The former pipeline scored every item while filtering,
    // then repeated the same expensive fuzzy matching while building the response.
    const scoredMedia=scope==="games"?[]:mediaResults
      .map(item=>({item,score:scoreResult(item,rawQuery)}))
      .filter(entry=>entry.score>0)
      .map(({item,score})=>({...item,search_score:score}));
    const scoredGames=(scope==="games"||scope==="all")?gameResults
      .map(item=>({item,score:scoreResult(item,rawQuery)}))
      .filter(entry=>entry.score>0)
      .map(({item,score})=>({...item,search_score:score})):[];
    combined=scope==="games"?scoredGames:scope==="all"?[...scoredMedia,...scoredGames]:scoredMedia;
  }

  const filterResult=(item:SearchRecord)=>{
    if(scope==="kids"&&!isFamilyRated(item)&&String(item.type||item.media_type||"").toLowerCase()!=="kids")return false;
    if(genre&&!textList(item.genres).some(value=>compact(value)===genre))return false;
    if(country&&!countryMatches(item,country))return false;
    if(year&&String(item.year||"")!==year)return false;
    if(ageRating&&String(item.ageRating||item.age_rating||item.contentRating||"").toLocaleLowerCase()!==ageRating)return false;
    return true;
  };
  combined=combined.filter(filterResult);

  if(scope!=="games")sources.push("Streamivio Editorial Catalogue");
  if(scope==="all"||scope==="games")sources.push("Ported 2 Browser");

  if(rawQuery&&!popular){
    if(sort==="title")combined.sort((a,b)=>String(a.title||a.name).localeCompare(String(b.title||b.name)));
    else if(sort==="year")combined.sort((a,b)=>Number(b.year||0)-Number(a.year||0));
    else if(sort==="rating")combined.sort((a,b)=>(numberOrUndefined(b.rating)||0)-(numberOrUndefined(a.rating)||0));
    else combined.sort((a,b)=>(b.search_score||0)-(a.search_score||0)||(numberOrUndefined(b.rating)||0)-(numberOrUndefined(a.rating)||0));
  }else if(sort==="title")combined.sort((a,b)=>String(a.title||a.name).localeCompare(String(b.title||b.name)));
  else if(sort==="year")combined.sort((a,b)=>Number(b.year||0)-Number(a.year||0));
  else if(popular)combined.sort((a,b)=>{
    // Put Streamivio's wider editorial library ahead of chart-only fallback data.
    // This keeps discovery shelves varied instead of showing only highly rated chart entries.
    const rank=(item:SearchRecord)=>item.source==="Streamivio Library"?0:
      String(item.source||"").toLowerCase().includes("popular")?1:
      String(item.source||"").toLowerCase().includes("imdb")?2:3;
    return rank(a)-rank(b)||(numberOrUndefined(b.rating)||0)-(numberOrUndefined(a.rating)||0);
  });
  else combined.sort((a,b)=>(numberOrUndefined(b.rating)||0)-(numberOrUndefined(a.rating)||0));

  const total=combined.length;
  const results=combined.slice(offset,offset+limit).map((entry: SearchRecord)=>{ const {search_score,...item}=entry; return item; });
  return NextResponse.json({
    results,total,limit,offset,hasMore:offset+results.length<total,query:rawQuery,
    sources:[...new Set(sources)],unavailable:[...new Set(unavailable)],database:catalogDatabase
  },{
    headers:{"Cache-Control":"public, max-age=20, s-maxage=60, stale-while-revalidate=180"}
  });
}
