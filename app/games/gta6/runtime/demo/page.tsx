"use client";

import { useEffect, useRef, useState } from "react";

type Vehicle = { x: number; y: number; angle: number; speed: number };

export default function CitySandbox() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new Set<string>());
  const vehicle = useRef<Vehicle>({ x: 480, y: 340, angle: -Math.PI / 2, speed: 0 });
  const [help, setHelp] = useState("Use WASD or arrow keys to drive. Connect a controller for gamepad input.");
  const [running, setRunning] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frame = 0;
    let raf = 0;
    const down = (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
      keys.current.add(event.key.toLowerCase());
    };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    const draw = () => {
      frame++;
      const w = canvas.width, h = canvas.height;
      const v = vehicle.current;
      const pad = navigator.getGamepads?.()[0];
      const steer = (keys.current.has("a") || keys.current.has("arrowleft") ? -1 : 0) +
        (keys.current.has("d") || keys.current.has("arrowright") ? 1 : 0) + (pad?.axes[0] ?? 0);
      const throttle = (keys.current.has("w") || keys.current.has("arrowup") ? 1 : 0) -
        (keys.current.has("s") || keys.current.has("arrowdown") ? 1 : 0) + (-(pad?.axes[1] ?? 0) > .18 ? -(pad?.axes[1] ?? 0) : 0);
      v.speed = Math.max(-2.4, Math.min(5.2, v.speed + throttle * .12));
      v.speed *= .985;
      v.angle += steer * (Math.abs(v.speed) * .012 + .012);
      v.x = (v.x + Math.cos(v.angle) * v.speed + w) % w;
      v.y = (v.y + Math.sin(v.angle) * v.speed + h) % h;

      ctx.fillStyle = "#101a20"; ctx.fillRect(0, 0, w, h);
      // City blocks and streets: original procedural placeholder environment.
      ctx.strokeStyle = "#27343a"; ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      for (let by = 0; by < h; by += 160) for (let bx = 0; bx < w; bx += 160) {
        ctx.fillStyle = ((bx + by) / 160) % 2 ? "#1b2b30" : "#203039";
        ctx.fillRect(bx + 12, by + 12, 56, 56);
        ctx.fillStyle = "#b58b61"; ctx.fillRect(bx + 20, by + 20, 4, 4); ctx.fillRect(bx + 54, by + 50, 4, 4);
      }
      ctx.strokeStyle = "#52636a"; ctx.lineWidth = 3; ctx.setLineDash([18, 18]);
      ctx.beginPath(); ctx.moveTo(0, 80); ctx.lineTo(w, 80); ctx.moveTo(0, 240); ctx.lineTo(w, 240); ctx.moveTo(80, 0); ctx.lineTo(80, h); ctx.moveTo(240, 0); ctx.lineTo(240, h); ctx.stroke(); ctx.setLineDash([]);
      // Vehicle.
      ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
      ctx.fillStyle = "#05080a"; ctx.fillRect(-17, -10, 38, 24);
      ctx.fillStyle = "#e8a06b"; ctx.fillRect(-18, -9, 36, 18);
      ctx.fillStyle = "#182b35"; ctx.fillRect(-6, -7, 13, 14);
      ctx.fillStyle = "#fff1cb"; ctx.fillRect(13, -6, 4, 4); ctx.fillRect(13, 2, 4, 4);
      ctx.restore();
      ctx.fillStyle = "#e8a06b"; ctx.font = "bold 12px system-ui"; ctx.fillText("STREAMIVIO CITY // PROTOTYPE", 18, 26);
      ctx.fillStyle = "#d6e0e3"; ctx.font = "11px system-ui"; ctx.fillText("SPEED " + Math.round(Math.abs(v.speed) * 18) + " KM/H", 18, 45);
      ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(w - 190, 14, 176, 48);
      ctx.fillStyle = "#fff"; ctx.fillText("WASD / ARROWS TO DRIVE", w - 180, 34); ctx.fillText("GAMEPAD LEFT STICK", w - 180, 50);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  return (
    <main className="min-h-screen bg-[#07090d] px-5 py-8 text-white md:px-10">
      <div className="mx-auto max-w-6xl">
        <a href="/games/gta6/runtime" className="text-xs font-bold uppercase tracking-[.22em] text-white/55 hover:text-white">← Runtime Lab</a>
        <header className="mt-8 mb-6">
          <p className="text-[10px] font-bold uppercase tracking-[.35em] text-[#e8a06b]">Streamivio engineering · milestone 01</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight md:text-6xl">City Sandbox</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/60">A first playable browser-side driving prototype. It uses original placeholder geometry and browser input—not GTA VI code, maps, characters or assets.</p>
        </header>
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#10131b]">
          <canvas ref={canvasRef} width={960} height={540} className="block aspect-video w-full bg-[#101a20]" aria-label="Playable top-down procedural city driving prototype" />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 p-4">
            <p className="text-xs text-white/55">Drive: W A S D / arrow keys · Controller: left stick</p>
            <button onClick={() => { vehicle.current = { x: 480, y: 340, angle: -Math.PI / 2, speed: 0 }; setHelp("Vehicle reset."); }} className="rounded-lg bg-[#e8a06b] px-4 py-2 text-xs font-bold text-black hover:bg-[#f1b98f]">Reset vehicle</button>
          </div>
        </div>
        <p className="mt-4 text-xs text-white/45" role="status">{help}</p>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#10131b] p-4"><p className="text-[10px] uppercase tracking-widest text-white/40">Milestone</p><p className="mt-2 font-bold">Playable input loop</p><p className="mt-1 text-xs text-white/50">Keyboard and gamepad polling</p></div>
          <div className="rounded-xl border border-white/10 bg-[#10131b] p-4"><p className="text-[10px] uppercase tracking-widest text-white/40">Renderer</p><p className="mt-2 font-bold">Canvas 2D prototype</p><p className="mt-1 text-xs text-white/50">Procedural streets and blocks</p></div>
          <div className="rounded-xl border border-white/10 bg-[#10131b] p-4"><p className="text-[10px] uppercase tracking-widest text-white/40">Next</p><p className="mt-2 font-bold">3D WebGL scene</p><p className="mt-1 text-xs text-white/50">Then WASM engine integration</p></div>
        </div>
        <p className="mt-7 text-[11px] leading-5 text-white/35">This is an original technical prototype, not a conversion or substitute for Grand Theft Auto VI. A true game port still requires authorized game source/code and a complete compatible engine and asset pipeline.</p>
      </div>
    </main>
  );
}
