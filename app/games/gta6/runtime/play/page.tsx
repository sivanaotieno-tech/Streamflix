"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Vehicle = { x: number; y: number; angle: number; speed: number; color: string; ai: number };
type Pedestrian = { x: number; y: number; phase: number };
type Mission = { x: number; y: number; title: string; reward: number };

const WORLD = 5200;
const ROAD = 150;
const BLOCK = 520;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export default function StreamivioOpenWorld() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [started, setStarted] = useState(false);
  const [hud, setHud] = useState({ speed: 0, cash: 250, mission: "Find the blue marker", vehicle: "Sentinel", health: 100 });
  const [paused, setPaused] = useState(false);
  const state = useRef({
    x: WORLD / 2, y: WORLD / 2, angle: 0, speed: 0, cash: 250, health: 100,
    keys: new Set<string>(), last: 0, elapsed: 0, missionIndex: 0, completed: 0,
    vehicles: [] as Vehicle[], people: [] as Pedestrian[], particles: [] as {x:number;y:number;life:number}[],
  });

  const missions: Mission[] = [
    { x: WORLD / 2 + 900, y: WORLD / 2 - 650, title: "Harbor delivery", reward: 350 },
    { x: WORLD / 2 - 1100, y: WORLD / 2 + 900, title: "Downtown pickup", reward: 500 },
    { x: WORLD / 2 + 1450, y: WORLD / 2 + 1150, title: "Sunset drop-off", reward: 650 },
  ];

  const begin = useCallback(() => {
    const s = state.current;
    s.x = WORLD / 2; s.y = WORLD / 2; s.angle = 0; s.speed = 0;
    s.cash = 250; s.health = 100; s.missionIndex = 0; s.completed = 0;
    s.vehicles = Array.from({length: 34}, (_, i) => ({
      x: 250 + (i * 397) % (WORLD - 500), y: 250 + (i * 683) % (WORLD - 500),
      angle: (i % 4) * Math.PI / 2, speed: 35 + (i % 5) * 9,
      color: ["#d8dce3", "#a6b8c9", "#b86b54", "#d2b56e", "#6c8c79"][i % 5], ai: i % 4,
    }));
    s.people = Array.from({length: 95}, (_, i) => ({ x: 200 + (i * 239) % (WORLD - 400), y: 200 + (i * 421) % (WORLD - 400), phase: i }));
    setHud({ speed: 0, cash: 250, mission: missions[0].title, vehicle: "Sentinel", health: 100 });
    setPaused(false); setStarted(true);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
      state.current.keys.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === "p") setPaused(v => !v);
    };
    const up = (e: KeyboardEvent) => state.current.keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !started) return;
    let raf = 0;
    const draw = (time: number) => {
      const s = state.current;
      const dt = Math.min((time - (s.last || time)) / 1000, 0.04);
      s.last = time;
      const w = canvas.width, h = canvas.height;
      if (!paused) {
        const k = s.keys;
        const accel = k.has("w") || k.has("arrowup");
        const brake = k.has("s") || k.has("arrowdown");
        const left = k.has("a") || k.has("arrowleft");
        const right = k.has("d") || k.has("arrowright");
        s.speed += (accel ? 250 : brake ? -330 : -100) * dt;
        s.speed = clamp(s.speed, -95, 330);
        const steer = (left ? -1 : 0) + (right ? 1 : 0);
        s.angle += steer * (1.1 + Math.abs(s.speed) / 100) * dt * (s.speed < 0 ? -1 : 1);
        s.x = clamp(s.x + Math.sin(s.angle) * s.speed * dt, 80, WORLD - 80);
        s.y = clamp(s.y - Math.cos(s.angle) * s.speed * dt, 80, WORLD - 80);
        s.elapsed += dt;
        for (const car of s.vehicles) {
          if (car.ai === 0) car.x += Math.sin(car.angle) * car.speed * dt;
          if (car.ai === 1) car.y += Math.cos(car.angle) * car.speed * dt;
          if (car.x < 60 || car.x > WORLD-60) car.angle = Math.PI - car.angle;
          if (car.y < 60 || car.y > WORLD-60) car.angle = -car.angle;
        }
        for (const p of s.people) { p.phase += dt; p.x += Math.sin(p.phase * .7) * dt * 7; p.y += Math.cos(p.phase * .5) * dt * 5; }
        const target = missions[s.missionIndex % missions.length];
        if (Math.hypot(s.x-target.x, s.y-target.y) < 90) {
          s.cash += target.reward; s.completed++; s.missionIndex++;
          setHud({ speed: Math.round(Math.abs(s.speed)*.22), cash: s.cash, mission: "Completed! " + missions[s.missionIndex % missions.length].title, vehicle: "Sentinel", health: s.health });
        }
        if (Math.abs(s.speed) > 140 && s.vehicles.some(v => Math.hypot(s.x-v.x,s.y-v.y)<42)) {
          s.speed *= -.28; s.health = Math.max(0, s.health - 3);
        }
      }

      const sx = s.x - w/2, sy = s.y - h/2;
      ctx.fillStyle = "#52735b"; ctx.fillRect(0,0,w,h);
      ctx.save(); ctx.translate(-sx,-sy);
      const minX = Math.floor(sx / BLOCK)-1, maxX = Math.ceil((sx+w)/BLOCK)+1;
      const minY = Math.floor(sy / BLOCK)-1, maxY = Math.ceil((sy+h)/BLOCK)+1;
      for(let gx=minX;gx<=maxX;gx++) for(let gy=minY;gy<=maxY;gy++){
        const x=gx*BLOCK,y=gy*BLOCK, r=hash(gx,gy);
        ctx.fillStyle="#303a40"; ctx.fillRect(x,y,BLOCK-ROAD,BLOCK-ROAD);
        ctx.fillStyle="#42494a"; ctx.fillRect(x+12,y+12,BLOCK-ROAD-24,BLOCK-ROAD-24);
        const bw=110+r*210,bh=100+hash(gx+4,gy+9)*230;
        ctx.fillStyle=["#77766f","#8b8174","#65777a","#9b8a72"][Math.floor(r*4)];
        ctx.fillRect(x+45,y+48,bw,bh);
        ctx.fillStyle="rgba(239,211,153,.35)";
        for(let wx=x+58;wx<x+45+bw-12;wx+=27) for(let wy=y+65;wy<y+48+bh-10;wy+=30) ctx.fillRect(wx,wy,9,12);
        ctx.fillStyle="#d1b77b"; ctx.fillRect(x+ROAD/2-2,y,4,BLOCK-ROAD);
        ctx.fillRect(x,y+ROAD/2-2,BLOCK-ROAD,4);
      }
      // Road grid and lane markings
      ctx.fillStyle="#34383b";
      for(let gx=minX;gx<=maxX+1;gx++) ctx.fillRect(gx*BLOCK-ROAD,sy-100,ROAD,h+200);
      for(let gy=minY;gy<=maxY+1;gy++) ctx.fillRect(sx-100,gy*BLOCK-ROAD,w+200,ROAD);
      ctx.strokeStyle="rgba(238,220,165,.7)"; ctx.lineWidth=3; ctx.setLineDash([22,24]);
      for(let gx=minX;gx<=maxX+1;gx++){ctx.beginPath();ctx.moveTo(gx*BLOCK-ROAD/2,sy-100);ctx.lineTo(gx*BLOCK-ROAD/2,sy+h+100);ctx.stroke();}
      for(let gy=minY;gy<=maxY+1;gy++){ctx.beginPath();ctx.moveTo(sx-100,gy*BLOCK-ROAD/2);ctx.lineTo(sx+w+100,gy*BLOCK-ROAD/2);ctx.stroke();}
      ctx.setLineDash([]);
      for(const car of s.vehicles) {
        ctx.save();ctx.translate(car.x,car.y);ctx.rotate(car.angle);
        ctx.fillStyle="#00000040";ctx.fillRect(-25,-12,56,30);
        ctx.fillStyle=car.color;ctx.fillRect(-25,-15,50,30);
        ctx.fillStyle="#263b4a";ctx.fillRect(-12,-12,24,24);
        ctx.fillStyle="#f6e5b1";ctx.fillRect(-23,-12,5,7);ctx.fillRect(18,-12,5,7);
        ctx.restore();
      }
      for(const p of s.people){ctx.fillStyle="#e6c9a2";ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fill();ctx.fillStyle="#26333a";ctx.fillRect(p.x-3,p.y+4,6,9);}
      const target=missions[s.missionIndex%missions.length];
      ctx.strokeStyle="#5cc8ff";ctx.lineWidth=5;ctx.beginPath();ctx.arc(target.x,target.y,38+Math.sin(time/180)*8,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="#5cc8ff";ctx.font="bold 18px Arial";ctx.fillText("MISSION",target.x-42,target.y-52);
      // Player vehicle
      ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);
      ctx.fillStyle="#0008";ctx.fillRect(-28,-17,62,40);
      ctx.fillStyle="#d7a34f";ctx.fillRect(-25,-15,50,30);
      ctx.fillStyle="#182b39";ctx.fillRect(-11,-12,23,24);
      ctx.fillStyle="#fff1c6";ctx.fillRect(-22,-13,5,7);ctx.fillRect(17,-13,5,7);
      ctx.fillStyle="#b74b3f";ctx.fillRect(-22,8,5,5);ctx.fillRect(17,8,5,5);
      ctx.restore();
      ctx.restore();

      // HUD
      const grad=ctx.createLinearGradient(0,0,0,130);grad.addColorStop(0,"#071016dd");grad.addColorStop(1,"#07101600");
      ctx.fillStyle=grad;ctx.fillRect(0,0,w,130);
      ctx.fillStyle="#fff";ctx.font="800 20px Arial";ctx.fillText("STREAMIVIO  /  LEONIDA",24,36);
      ctx.fillStyle="#9eabb3";ctx.font="12px Arial";ctx.fillText("OPEN-WORLD DRIVER",25,57);
      ctx.fillStyle="#f1c27b";ctx.font="bold 22px Arial";ctx.fillText("$"+s.cash.toLocaleString(),w-180,38);
      ctx.fillStyle="#fff";ctx.font="bold 15px Arial";ctx.fillText(Math.round(Math.abs(s.speed)*.22)+" KM/H",w-180,62);
      ctx.fillStyle="#ffffffaa";ctx.font="13px Arial";ctx.fillText("WASD / ARROWS  DRIVE     P  PAUSE",24,h-24);
      // minimap
      const mx=w-154,my=92,ms=126;
      ctx.fillStyle="#071016dd";ctx.fillRect(mx-8,my-8,ms+16,ms+16);
      ctx.fillStyle="#56645b";ctx.fillRect(mx,my,ms,ms);
      ctx.fillStyle="#34383b";
      for(let i=0;i<5;i++){ctx.fillRect(mx+i*32,my,8,ms);ctx.fillRect(mx,my+i*32,ms,8);}
      const tx=mx+((missions[s.missionIndex%missions.length].x/WORLD)*ms),ty=my+((missions[s.missionIndex%missions.length].y/WORLD)*ms);
      ctx.fillStyle="#5cc8ff";ctx.beginPath();ctx.arc(tx,ty,4,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#f1c27b";ctx.beginPath();ctx.arc(mx+(s.x/WORLD)*ms,my+(s.y/WORLD)*ms,4,0,Math.PI*2);ctx.fill();
      if(paused){ctx.fillStyle="#03070acc";ctx.fillRect(0,0,w,h);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="900 42px Arial";ctx.fillText("PAUSED",w/2,h/2);ctx.font="15px Arial";ctx.fillText("Press P to resume",w/2,h/2+32);ctx.textAlign="left";}
      if(s.health<=0){ctx.fillStyle="#03070add";ctx.fillRect(0,0,w,h);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="900 34px Arial";ctx.fillText("VEHICLE DISABLED",w/2,h/2);ctx.font="15px Arial";ctx.fillText("Restart the session to drive again",w/2,h/2+30);ctx.textAlign="left";}
      if(time-s.last>1000) s.last=time;
      raf=requestAnimationFrame(draw);
    };
    raf=requestAnimationFrame(draw);
    const hudTimer=window.setInterval(()=>{const s=state.current;setHud({speed:Math.round(Math.abs(s.speed)*.22),cash:s.cash,mission:missions[s.missionIndex%missions.length].title,vehicle:"Sentinel",health:s.health});},500);
    return ()=>{cancelAnimationFrame(raf);window.clearInterval(hudTimer);};
  }, [started, paused, missions]);

  return (
    <main className="min-h-screen bg-[#080b10] text-white">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-4 md:px-9">
        <a href="/games/gta6" className="text-xs font-black tracking-[.2em] text-white/60 hover:text-white">← STREAMIVIO GAMES</a>
        <span className="text-[10px] font-bold tracking-[.3em] text-[#e8b36d]">BROWSER GAME PROJECT</span>
      </header>
      <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-[10px] font-bold tracking-[.3em] text-[#e8b36d]">ORIGINAL OPEN-WORLD BUILD</p><h1 className="mt-2 text-3xl font-black md:text-5xl">LEONIDA <span className="text-white/35">DRIVER</span></h1><p className="mt-2 text-sm text-white/45">A playable, independently built city-driving world for Chrome.</p></div>
          <div className="flex gap-2"><button onClick={()=>setPaused(v=>!v)} disabled={!started} className="rounded-xl border border-white/15 px-4 py-3 text-xs font-bold disabled:opacity-30">{paused?"RESUME":"PAUSE"}</button><button onClick={begin} className="rounded-xl bg-[#e8b36d] px-5 py-3 text-xs font-black tracking-wider text-black">{started?"RESTART":"START DRIVING"}</button></div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101820] shadow-2xl">
          <canvas ref={canvasRef} width={1440} height={810} className="block aspect-video w-full" />
          {!started && <div className="flex aspect-video flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#29404b_0%,#101820_55%,#080b10_100%)] px-6 text-center"><p className="text-[10px] font-bold tracking-[.35em] text-[#e8b36d]">STREAMIVIO ORIGINAL GAME</p><h2 className="mt-4 text-4xl font-black md:text-7xl">THE CITY IS YOURS.</h2><p className="mt-4 max-w-xl text-sm leading-6 text-white/55">Explore a sprawling coastal city, navigate traffic, and complete delivery jobs. Start driving to enter the world.</p><button onClick={begin} className="mt-7 rounded-xl bg-[#e8b36d] px-8 py-4 text-sm font-black tracking-wider text-black">ENTER THE CITY</button></div>}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[["SPEED",hud.speed+" KM/H"],["CASH","$"+hud.cash.toLocaleString()],["VEHICLE",hud.vehicle],["CONDITION",hud.health+"%"]].map(([label,value])=><div key={label} className="rounded-xl border border-white/10 bg-white/[.035] p-4"><p className="text-[9px] font-bold tracking-[.25em] text-white/40">{label}</p><p className="mt-2 text-lg font-black">{value}</p></div>)}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr]">
          <section className="rounded-xl border border-white/10 bg-white/[.035] p-5"><p className="text-[10px] font-bold tracking-[.25em] text-[#e8b36d]">CURRENT OBJECTIVE</p><p className="mt-2 text-xl font-bold">{hud.mission}</p><p className="mt-2 text-xs text-white/45">Drive to the blue marker on the minimap to complete the job and earn cash.</p></section>
          <section className="rounded-xl border border-white/10 bg-white/[.035] p-5"><p className="text-[10px] font-bold tracking-[.25em] text-[#e8b36d]">CONTROLS</p><p className="mt-2 text-sm text-white/70">W / ↑ Accelerate · S / ↓ Brake or reverse · A / ← Steer left · D / → Steer right · P Pause</p><p className="mt-2 text-xs text-white/40">Keyboard controls are active while this page is open.</p></section>
        </div>
        <p className="mt-6 text-center text-[10px] leading-5 text-white/30">LEONIDA DRIVER is an original Streamivio browser game. It is not Grand Theft Auto VI and does not use Rockstar game code or assets.</p>
      </div>
    </main>
  );
}
