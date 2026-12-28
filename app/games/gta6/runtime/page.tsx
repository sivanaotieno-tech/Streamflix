"use client";

import { useEffect, useRef, useState } from "react";
import { createStreamivioWasmHost } from "./wasm-host";

type RuntimeStatus = "idle" | "loading" | "running" | "error";

export default function BrowserRuntimeLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<ReturnType<typeof createStreamivioWasmHost> | null>(null);
  const [status, setStatus] = useState<RuntimeStatus>("idle");
  const [message, setMessage] = useState("The browser host is ready. A game-engine module implementing ABI v1 is required.");
  const [fileName, setFileName] = useState("");
  const [gpuAvailable, setGpuAvailable] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(false);
  const [gamepadConnected, setGamepadConnected] = useState(false);

  useEffect(() => {
    setGpuAvailable("gpu" in navigator);
    setWebglAvailable(Boolean(canvasRef.current?.getContext("webgl2")));
    const updatePads = () => setGamepadConnected(Array.from(navigator.getGamepads()).some(Boolean));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.target instanceof HTMLInputElement) return;
      hostRef.current?.key(event.keyCode, true);
    };
    const onKeyUp = (event: KeyboardEvent) => hostRef.current?.key(event.keyCode, false);
    window.addEventListener("gamepadconnected", updatePads);
    window.addEventListener("gamepaddisconnected", updatePads);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    updatePads();
    return () => {
      window.removeEventListener("gamepadconnected", updatePads);
      window.removeEventListener("gamepaddisconnected", updatePads);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      hostRef.current?.stop();
      hostRef.current = null;
    };
  }, []);

  async function loadRuntime(file?: File) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".wasm")) {
      setStatus("error");
      setMessage("Choose a WebAssembly module. Xbox package files are not browser runtime modules.");
      return;
    }
    hostRef.current?.stop();
    hostRef.current = null;
    setStatus("loading");
    setFileName(file.name);
    setMessage("Checking WebAssembly module and Streamivio ABI v1…");
    try {
      const canvas = canvasRef.current;
      if (!canvas) throw new Error("The WebGL canvas is unavailable.");
      const host = createStreamivioWasmHost(canvas);
      hostRef.current = host;
      const result = await host.load(await file.arrayBuffer());
      host.start();
      setStatus("running");
      setMessage("ABI v1 initialized. Exported symbols: " + result.exports.join(", "));
    } catch (error) {
      hostRef.current?.stop();
      hostRef.current = null;
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "The runtime module could not be initialized.");
    }
  }

  return (
    <main className="min-h-screen bg-[#07090d] px-5 py-8 text-white md:px-10">
      <div className="mx-auto max-w-6xl">
        <a href="/games/gta6" className="text-xs font-bold uppercase tracking-[.22em] text-white/55 hover:text-white">← GTA VI project</a>
        <header className="mt-8 border-b border-white/10 pb-7">
          <p className="text-[10px] font-bold uppercase tracking-[.35em] text-[#e8a06b]">Streamivio engineering</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight md:text-6xl">Browser Game Runtime</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-white/60">A WebAssembly host for Chrome with versioned engine ABI validation, WebGL2 frame presentation, frame scheduling, keyboard input and gamepad forwarding.</p>
          <a href="/games/gta6/runtime/play" className="mt-6 inline-flex rounded-xl bg-[#e8a06b] px-5 py-3 text-xs font-black tracking-wider text-black transition hover:bg-[#f2bd8d]">PLAY THE STREAMIVIO OPEN WORLD ↗</a>
        </header>

        <section className="mt-7 grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#10131b]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-white/40">Runtime surface</p><p className="mt-1 text-sm font-semibold">WebGL 2 frame output</p></div>
              <span className={"rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider " + (status === "running" ? "bg-emerald-400/15 text-emerald-300" : status === "error" ? "bg-red-400/15 text-red-300" : "bg-white/10 text-white/55")}>{status}</span>
            </div>
            <div className="bg-black p-3"><canvas ref={canvasRef} width={1280} height={720} tabIndex={0} aria-label="Streamivio WebGL runtime output" className="aspect-video w-full rounded-lg bg-[#080d15] outline-none" /></div>
            <div className="p-5"><p className="text-xs font-semibold text-white/80">{fileName || "No engine module loaded"}</p><p className="mt-2 break-words text-xs leading-6 text-white/50" role="status">{message}</p></div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#10131b] p-5">
              <p className="text-[10px] font-bold uppercase tracking-[.25em] text-[#e8a06b]">Browser capabilities</p>
              <div className="mt-5 space-y-4 text-sm">
                <div className="flex items-center justify-between"><span className="text-white/65">WebAssembly</span><strong className="text-emerald-300">Supported</strong></div>
                <div className="flex items-center justify-between"><span className="text-white/65">WebGL 2</span><strong className={webglAvailable ? "text-emerald-300" : "text-red-300"}>{webglAvailable ? "Available" : "Unavailable"}</strong></div>
                <div className="flex items-center justify-between"><span className="text-white/65">WebGPU API</span><strong className={gpuAvailable ? "text-emerald-300" : "text-amber-300"}>{gpuAvailable ? "Detected" : "Not detected"}</strong></div>
                <div className="flex items-center justify-between"><span className="text-white/65">Gamepad</span><strong className={gamepadConnected ? "text-emerald-300" : "text-white/50"}>{gamepadConnected ? "Connected" : "Waiting"}</strong></div>
              </div>
            </div>
            <label className="block cursor-pointer rounded-2xl border border-[#e8a06b]/40 bg-[#e8a06b]/10 p-5 transition hover:bg-[#e8a06b]/15">
              <span className="text-[10px] font-bold uppercase tracking-[.25em] text-[#e8a06b]">Load a compatible engine</span>
              <span className="mt-2 block text-lg font-bold">Choose ABI v1 .wasm</span>
              <span className="mt-2 block text-xs leading-5 text-white/55">The module must implement the Streamivio exports and RGBA frame-buffer contract.</span>
              <input className="mt-4 block w-full text-xs text-white/70 file:mr-3 file:rounded-lg file:border-0 file:bg-[#e8a06b] file:px-4 file:py-2 file:font-bold file:text-black" type="file" accept=".wasm,application/wasm" onChange={(event) => loadRuntime(event.target.files?.[0])} />
            </label>
            <div className="rounded-2xl border border-white/10 bg-[#10131b] p-5">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-white/65">Runtime ABI v1</p>
              <ol className="mt-4 space-y-3 text-xs leading-5 text-white/55">
                <li><span className="mr-2 text-[#e8a06b]">01</span>Engine exports init, update, render, resize and shutdown.</li>
                <li><span className="mr-2 text-[#e8a06b]">02</span>Host imports logging, monotonic time and RGBA frame presentation.</li>
                <li><span className="mr-2 text-[#e8a06b]">03</span>Keyboard and gamepad events are forwarded to the engine.</li>
                <li><span className="mr-2 text-[#e8a06b]">04</span>Frame buffers are bounds-checked before WebGL upload.</li>
              </ol>
            </div>
          </aside>
        </section>

        <section className="mt-6 rounded-2xl border border-[#e8a06b]/25 bg-[#e8a06b]/5 p-5">
          <p className="text-sm font-bold text-[#e8a06b]">GTA VI game implementation: not present</p>
          <p className="mt-2 text-xs leading-6 text-white/60">The CYBERLEEK Xbox package is not a WebAssembly engine module and cannot supply the missing browser game implementation by itself. This page is the browser runtime host; authorized game engine code and compatible game content are still required before GTA VI can run here.</p>
          <a href="https://github.com/sivanaotieno-tech/Streamflix/blob/gta6-browser-runtime-foundation/public/streamivio-runtime/streamivio_wasm_abi.h" target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold text-white underline decoration-[#e8a06b] underline-offset-4">View the C/C++ runtime ABI header ↗</a>
        </section>
      </div>
    </main>
  );
}
