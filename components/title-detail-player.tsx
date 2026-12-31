"use client";

import { useEffect, useRef, useState } from "react";
import { ACTIVE_PROFILE_KEY, FAMILY_PROFILES_KEY, continueWatchingKeyFor, isKidsSafe, progressKeyFor } from "@/lib/family-profiles";
type Props = { id: string; title: string; kind: "movie" | "tv"; imdbId?: string; mediaType?: string; ageRating?: string };
type SeasonOption = { season: number; episodes: { episode: number; title: string }[] };
type PropsWithSeasons = Props & { seasons?: SeasonOption[] };
export function TitleDetailPlayer({ id, title, kind, imdbId, mediaType, ageRating, seasons }: PropsWithSeasons) {
 const [loading,setLoading]=useState(false),[playerUrl,setPlayerUrl]=useState(""),[format,setFormat]=useState<"mp4"|"hls"|"embed"|"bingeapi"|"">(""),[error,setError]=useState(""),[notice,setNotice]=useState(""),[audio,setAudio]=useState<"sub"|"dub">("sub");
 const [season,setSeason]=useState(seasons?.[0]?.season??1),[episode,setEpisode]=useState(seasons?.[0]?.episodes[0]?.episode??1),[activeProfileId,setActiveProfileId]=useState("adult"),[kidsProfile,setKidsProfile]=useState(false),[profileReady,setProfileReady]=useState(false),[resumeAt,setResumeAt]=useState(0);const videoRef=useRef<HTMLVideoElement|null>(null),lastSavedSecondsRef=useRef(0);
 const [loadedSeasons,setLoadedSeasons]=useState<SeasonOption[]>(seasons||[]);
 const [episodeInfoLoading,setEpisodeInfoLoading]=useState(kind==="tv");
 useEffect(()=>{if(kind!=="tv")return;const params=new URLSearchParams({id, title});fetch("/api/stream/episodes?"+params.toString(),{cache:"no-store"}).then(async response=>{const data=await response.json();if(response.ok&&Array.isArray(data.seasons)&&data.seasons.length){setLoadedSeasons(data.seasons);setSeason(data.seasons[0].season);setEpisode(data.seasons[0].episodes?.[0]?.episode??1);}}).catch(()=>{}).finally(()=>setEpisodeInfoLoading(false));},[id,title,kind]);
 const seasonOptions=loadedSeasons.length?loadedSeasons.map(entry=>entry.season):[];
 const selectedSeason=loadedSeasons.find(entry=>entry.season===season);
 const episodeOptions=selectedSeason?.episodes.map(entry=>entry.episode)??[];
 const directProgressId=imdbId||id;
 const kidsAllowed=isKidsSafe({type:mediaType||kind,ageRating});
 useEffect(()=>{try{const id=localStorage.getItem(ACTIVE_PROFILE_KEY)||"adult";const profiles=JSON.parse(localStorage.getItem(FAMILY_PROFILES_KEY)||"[]");setActiveProfileId(id);setKidsProfile(Array.isArray(profiles)&&profiles.some((profile:any)=>profile&&profile.id===id&&profile.kids===true));}catch(e){console.error("Family profile could not be checked for playback",e);setKidsProfile(true);setError("Family profile settings could not be read; playback is blocked for safety.");}finally{setProfileReady(true);}},[]);
 const saveProgress=(seconds:number,duration:number,force=false)=>{if(!force&&duration>0&&Math.abs(seconds-lastSavedSecondsRef.current)<5)return;lastSavedSecondsRef.current=seconds;try{localStorage.setItem(progressKeyFor(directProgressId,activeProfileId),String(seconds));const key=continueWatchingKeyFor(activeProfileId);const saved=JSON.parse(localStorage.getItem(key)||"[]");const item={id,title,type:mediaType||kind,source:"Title page",imdbId,ageRating};const previous=Array.isArray(saved)?saved.filter((entry:any)=>entry?.item&&String(entry.item.id)!==String(id)):[];localStorage.setItem(key,JSON.stringify([{item,seconds:Math.max(0,seconds),duration:Math.max(0,duration),updatedAt:Date.now()},...previous].slice(0,20)));}catch(e){console.error("Playback progress could not be saved",e);setError("Playback progress could not be saved in this browser.");}};
 useEffect(()=>{if(!playerUrl||format!=="hls")return;const video=videoRef.current;if(!video)return;let cancelled=false,hls:any=null,script:HTMLScriptElement|null=null;
 const attach=()=>{if(cancelled)return;const Hls=(window as any).Hls;if(Hls?.isSupported()){hls=new Hls({enableWorker:true});hls.loadSource(playerUrl);hls.attachMedia(video);hls.on(Hls.Events.ERROR,(_e:unknown,data:any)=>{if(data?.fatal&&!cancelled)setError("HLS stream failed. Check source availability and CORS.");});}else if(video.canPlayType("application/vnd.apple.mpegurl"))video.src=playerUrl;else setError("This browser cannot play HLS.");};
 if((window as any).Hls)attach();else{script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js";script.async=true;script.onload=attach;script.onerror=()=>{if(!cancelled)setError("Could not load HLS player.");};document.head.appendChild(script);}return()=>{cancelled=true;hls?.destroy();if(script?.parentNode)script.parentNode.removeChild(script);};},[playerUrl,format]);
 async function play(ep=episode,s=season){if(kidsProfile&&!kidsAllowed){setError("This title is not available in the kids profile.");return;}setLoading(true);setError("");setNotice("");setPlayerUrl("");setFormat("");try{const anime=String(mediaType||"").toLowerCase()==="anime";const params=new URLSearchParams({id,title,type:anime?"anime":kind});if(imdbId)params.set("imdb_id",imdbId);if(anime){params.set("audio",audio);params.set("season",String(s));params.set("episode",String(ep));}if(kind==="tv"){params.set("season",String(s));params.set("episode",String(ep));}const response=await fetch("/api/playback?"+params.toString(),{cache:"no-store"});const payload=await response.json().catch(()=>({}));if(!response.ok||payload?.available!==true)throw new Error(typeof payload?.error==="string"?payload.error:"No authorised playback source configured.");setNotice(typeof payload.notice==="string"?payload.notice:"");if(payload.format!=="mp4"&&payload.format!=="hls")throw new Error("Unsupported playback format.");if(typeof payload.stream_url!=="string"||!payload.stream_url.startsWith("https://"))throw new Error("No valid HTTPS stream URL returned.");let savedSeconds=0;try{savedSeconds=Number(localStorage.getItem(progressKeyFor(directProgressId,activeProfileId))||0);}catch(storageError){console.error("Saved playback position could not be read",storageError);setError("Saved playback position could not be read from this browser.");}setResumeAt(Number.isFinite(savedSeconds)&&savedSeconds>0?savedSeconds:0);saveProgress(Number.isFinite(savedSeconds)?savedSeconds:0,0);setFormat(payload.format);setPlayerUrl(payload.stream_url);}catch(e){setError(e instanceof Error?e.message:"Playback unavailable.");}finally{setLoading(false);}}
 if(!profileReady)return <p role="status" className="mt-8 rounded-xl border border-white/10 p-4 text-sm text-zinc-400">Checking family profile settings…</p>;
 if(kidsProfile&&!kidsAllowed)return <p role="alert" className="mt-8 rounded-xl border border-amber-500/20 bg-amber-950/20 p-4 text-sm text-amber-200">This title is not available in the kids profile because it is not in the kids catalog or approved for a child-safe rating.</p>;
 return (
  <section className="mt-8 space-y-5">
   <div className="rounded-2xl border border-white/10 bg-[#111] p-4">
    <p className="mb-3 text-xs font-semibold uppercase tracking-[.2em] text-zinc-500">Playback network</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
     {[
      {name:"Stark",alt:"Iron Man arc reactor",src:"https://image.pngaaa.com/113/19113-middle.png"},
      {name:"S.H.I.E.L.D.",alt:"S.H.I.E.L.D. eagle emblem",src:"https://cdn.imgbin.com/13/23/11/imgbin-s-h-i-e-l-d-logo-marvel-cinematic-universe-hydra-marvel-comics-black-shield-black-eagle-logo-nhMQDaRgt9yv5xyDj3ux9M2PY.jpg"},
      {name:"Wakanda",alt:"Black Panther emblem",src:"https://www.vhv.rs/dpng/d/5-56903_black-panther-logo-png-transparent-png.png"},
      {name:"Quantum",alt:"Ant-Man Quantumania logo",src:"https://images.seeklogo.com/logo-png/45/1/ant-man-and-the-wasp-quantumania-logo-png_seeklogo-455812.png"},
      {name:"DOOM",alt:"Doctor Doom mask",src:"https://wallpapers.com/images/featured/dr-doom-png-3oztuhafsmcudyzu.jpg"}
     ].map(item=><div key={item.name} className="flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-black/30 p-2">
      <img src={item.src} alt={item.alt} loading="lazy" referrerPolicy="no-referrer" className="h-10 w-10 shrink-0 rounded-lg bg-zinc-900 object-contain"/>
      <span className="truncate text-xs font-semibold text-zinc-200">{item.name}</span>
     </div>)}
    </div>
    <p className="mt-3 text-[11px] text-zinc-500">MCU-inspired provider identities. Source adapters remain disabled until authorised playback endpoints are configured.</p>
   </div>
   {kind==="tv"&&<div className="rounded-2xl border border-white/10 bg-[#111] p-4 sm:p-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
     <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-zinc-500">Episodes</p><h2 className="mt-1 text-xl font-bold">Choose an episode</h2></div>
     <label className="text-xs text-zinc-400">Season
      <select value={season} onChange={e=>{const nextSeason=Number(e.target.value);setSeason(nextSeason);setEpisode(loadedSeasons.find(entry=>entry.season===nextSeason)?.episodes[0]?.episode??1);}} className="ml-2 rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-white">
       {seasonOptions.map(s=><option key={s} value={s}>Season {s}</option>)}
      </select>
     </label>
    </div>
    {episodeInfoLoading?<p className="mt-4 text-sm text-zinc-400">Loading episode information…</p>:episodeOptions.length===0?<p className="mt-4 text-sm text-zinc-400">Episode information is not available for this title yet. No placeholder episodes are shown.</p>:<div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
     {episodeOptions.map(ep=>{const episodeTitle=selectedSeason?.episodes.find(entry=>entry.episode===ep)?.title;return <button key={ep} type="button" onClick={()=>setEpisode(ep)} aria-pressed={episode===ep} className={"group rounded-xl border p-3 text-left transition "+(episode===ep?"border-white bg-white text-black":"border-white/10 bg-black/30 text-white hover:border-white/40 hover:bg-white/[.06]")}>
      <div className="flex items-center justify-between"><span className="text-[10px] uppercase tracking-wider opacity-60">Episode</span>{episode===ep&&<span>✓</span>}</div>
      <div className="mt-1 text-lg font-bold">{String(ep).padStart(2,"0")}</div>
      <div className="mt-1 text-[11px] opacity-60">{episodeTitle||"Season "+season}</div>
     </button>;})}
    </div>}
    {episodeOptions.length>0&&<p className="mt-3 text-xs text-zinc-500">Selected: Season {season}, Episode {episode}</p>}
    <button onClick={()=>void play(episode,season)} disabled={loading} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#e50914] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{loading?"Connecting…":"Play S"+season+" · E"+episode}</button>
   </div>}
   {String(mediaType||"").toLowerCase()==="anime"&&<label className="mr-3 inline-flex items-center gap-2 text-sm text-zinc-300">Audio <select value={audio} onChange={e=>setAudio(e.target.value as "sub"|"dub")} className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2"><option value="sub">Sub</option><option value="dub">Dub</option></select></label>}{kind==="movie"&&<button type="button" onClick={()=>void play()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-[#e50914] px-6 py-3 text-sm font-bold text-white disabled:opacity-60">{loading?"Connecting…":"▶ Play movie"}</button>}
   {error&&<p role="status" className="rounded-lg border border-amber-900/50 bg-amber-950/20 p-3 text-sm text-amber-200">{error}</p>}
   
   {playerUrl&&<div className="overflow-hidden rounded-xl bg-black"><video ref={videoRef} key={playerUrl} controls playsInline preload="metadata" className="aspect-video w-full" src={format==="mp4"?playerUrl:undefined} onLoadedMetadata={event=>{const video=event.currentTarget;if(resumeAt>0&&Number.isFinite(video.duration)&&video.duration>0)video.currentTime=Math.min(resumeAt,Math.max(0,video.duration-1));}} onTimeUpdate={event=>{const video=event.currentTarget;saveProgress(Math.floor(video.currentTime),Number.isFinite(video.duration)?video.duration:0);}} onPause={event=>{const video=event.currentTarget;saveProgress(Math.floor(video.currentTime),Number.isFinite(video.duration)?video.duration:0);}} onEnded={()=>{try{localStorage.removeItem(progressKeyFor(directProgressId,activeProfileId));const key=continueWatchingKeyFor(activeProfileId);const saved=JSON.parse(localStorage.getItem(key)||"[]");localStorage.setItem(key,JSON.stringify(Array.isArray(saved)?saved.filter((entry:any)=>String(entry?.item?.id)!==String(id)):[]));setResumeAt(0);}catch(e){console.error("Completed playback progress could not be cleared",e);setError("Completed playback progress could not be cleared from this browser.");}}} onError={()=>setError("The media host did not deliver a playable stream.")}>Your browser cannot play this video format.</video>{notice&&<p className="px-3 py-2 text-xs text-zinc-400">{notice}</p>}<p className="px-3 pb-3 text-xs text-zinc-500">{format.toUpperCase()} · DOOM engine</p></div>}
  </section>
 );
}
