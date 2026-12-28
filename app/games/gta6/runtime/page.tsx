"use client";

import { useEffect, useRef, useState } from "react";

type RuntimeStatus = "idle" | "loading" | "ready" | "error";

export default function BrowserRuntimeLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const instanceRef = useRef<WebAssembly.Instance | null>(null);
  const [status, setStatus] = useState<RuntimeStatus>("idle");
  const [message, setMessage] = useState("Choose a WebAssembly runtime module to begin.");
  const [fileName, setFileName] = useState("");
  const [gpuAvailable, setGpuAvailable] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(false);
  const [gamepadConnected, setGamepadConnected] = useState(false);

  useEffect(() => {
    setGpuAvailable("gpu" in navigator);
    setWebglAvailable(Boolean(canvasRef.current?.getContext("webgl2")));
    const updatePads = () => setGamepadConnected(Array.from(navigator.getGamepads()).some(Boolean));
    window.addEventListener("gamepadconnected", updatePads);
    window.addEventListener("gamepaddisconnected", updatePads);
    updatePads();
    return () => {
      window.removeEventListener("gamepadconnected", updatePads);
      window.removeEventListener("gamepaddisconnected", updatePads);
    };
  }, []);

  async function loadRuntime(file?: File) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".wasm")) {
      setStatus("error");
      setMessage("Select a compiled .wasm runtime module. Xbox package files are not WebAssembly modules.");
      return;
    }
    setStatus("loading");
    setFileName(file.name);
    setMessage("Loading module and checking its exported runtime interface…");
    try {
      const bytes = await file.arrayBuffer();
      const imports = {
        env: {
          log: (value: number) => console.info("[Streamivio WASM]", value),
          abort: () => { throw new Error("The WebAssembly module called abort()."); },
          emscripten_notify_memory_growth: () => undefined,
        },
        wasi_snapshot_preview1: {
          proc_exit: (code: number) => { throw new Error("WASI process exited with code " + code); },
          fd_write: () => 0,
          fd_close: () => 0,
          fd_seek: () => 0,
        },
      };
      const result = await WebAssembly.instantiate(bytes, imports);
      instanceRef.current = result.instance;
      const exports = result.instance.exports as Record<string, unknown>;
      const names = Object.keys(exports);
      const canvas = canvasRef.current;
      const gl = canvas?.getContext("webgl2", { antialias: true, powerPreference: "high-performance" });
      if (!gl) throw new Error("WebGL 2 is unavailable in this browser.");
      const start = exports._start ?? exports.main;
      if (typeof start === "function") {
        try { (start as () => void)(); } catch (error) {
          console.warn("Module entry point returned an error:", error);
        }
      }
      setStatus("ready");
      setMessage("Module loaded. Exports: " + (names.join(", ") || "none") + ". This confirms the WASM host only; it does not mean an Xbox game executable has been converted.");
    } catch (error) {
      instanceRef.current = null;
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "The module could not be loaded.");
    }
  }

  return (
    <main className="min-h-screen bg-[#07090d] px-5 py-8 text-white md:px-10">
      <div className="mx-auto max-w-6xl">
        <a href="/games/gta6" className="text-xs font-bold uppercase tracking-[.22em] text-white/55 hover:text-white">← GTA VI project</a>
        <header className="mt-8 border-b border-white/10 pb-7">
          <p className="text-[10px] font-bold uppercase tracking-[.35em] text-[#e8a06b]">Streamivio engineering</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight md:text-6xl">Browser Runtime Lab</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-white/60">The first browser-runtime foundation: WebAssembly module loading, WebGL 2 context creation, browser capability checks and gamepad detection. This is an engine host prototype, not a playable GTA VI conversion.</p>
        </header>

        <div className="mt-6"><a href="/games/gta6/runtime/demo" className="inline-flex items-center gap-2 rounded-xl bg-[#e8a06b] px-5 py-3 text-sm font-black text-black transition hover:bg-[#f1b98f]">▶ Launch playable City Sandbox</a><p className="mt-2 text-xs text-white/45">Original browser driving prototype · keyboard and gamepad support</p></div>

        <section className="mt-7 grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#10131b]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.22em] text-white/40">Runtime surface</p>
                <p className="mt-1 text-sm font-semibold">WebGL 2 host canvas</p>
              </div>
              <span className={"rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider " + (status === "ready" ? "bg-emerald-400/15 text-emerald-300" : status === "error" ? "bg-red-400/15 text-red-300" : "bg-white/10 text-white/55")}>{status}</span>
            </div>
            <div className="bg-black p-3">
              <canvas ref={canvasRef} width={1280} height={720} className="aspect-video w-full rounded-lg bg-[#080d15]" />
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold text-white/80">{fileName || "No module selected"}</p>
              <p className="mt-2 break-words text-xs leading-6 text-white/50" role="status">{message}</p>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#10131b] p-5">
              <p className="text-[10px] font-bold uppercase tracking-[.25em] text-[#e8a06b]">Host capabilities</p>
              <div className="mt-5 space-y-4 text-sm">
                <div className="flex items-center justify-between"><span className="text-white/65">WebAssembly</span><strong className="text-emerald-300">Supported</strong></div>
                <div className="flex items-center justify-between"><span className="text-white/65">WebGL 2</span><strong className="text-white/80">{webglAvailable ? "Available" : "Unavailable"}</strong></div>
                <div className="flex items-center justify-between"><span className="text-white/65">WebGPU API</span><strong className={gpuAvailable ? "text-emerald-300" : "text-amber-300"}>{gpuAvailable ? "Detected" : "Not detected"}</strong></div>
                <div className="flex items-center justify-between"><span className="text-white/65">Gamepad</span><strong className={gamepadConnected ? "text-emerald-300" : "text-white/50"}>{gamepadConnected ? "Connected" : "Waiting"}</strong></div>
              </div>
            </div>
            <label className="block cursor-pointer rounded-2xl border border-[#e8a06b]/40 bg-[#e8a06b]/10 p-5 transition hover:bg-[#e8a06b]/15">
              <span className="text-[10px] font-bold uppercase tracking-[.25em] text-[#e8a06b]">Load a compatible module</span>
              <span className="mt-2 block text-lg font-bold">Choose .wasm file</span>
              <span className="mt-2 block text-xs leading-5 text-white/55">Loads a WebAssembly module into this browser tab. It does not accept Xbox .xex or encrypted package files.</span>
              <input className="mt-4 block w-full text-xs text-white/70 file:mr-3 file:rounded-lg file:border-0 file:bg-[#e8a06b] file:px-4 file:py-2 file:font-bold file:text-black" type="file" accept=".wasm,application/wasm" onChange={(event) => loadRuntime(event.target.files?.[0])} />
            </label>
            <div className="rounded-2xl border border-white/10 bg-[#10131b] p-5">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-white/65">Next engine milestones</p>
              <ol className="mt-4 space-y-3 text-xs leading-5 text-white/55">
                <li><span className="mr-2 text-[#e8a06b]">01</span>Define a stable C/C++ to WASM runtime ABI.</li>
                <li><span className="mr-2 text-[#e8a06b]">02</span>Implement input, audio, filesystem and threading adapters.</li>
                <li><span className="mr-2 text-[#e8a06b]">03</span>Build a clean-room renderer and asset pipeline.</li>
                <li><span className="mr-2 text-[#e8a06b]">04</span>Integrate only game code and assets that are authorized for conversion.</li>
              </ol>
            </div>
          </aside>
        </section>
        <p className="mt-7 text-[11px] leading-5 text-white/35">A console executable is not a browser module. A real port requires a compatible reimplementation or authorized source-level port of the game engine, its platform services and graphics pipeline. This page is the browser host starting point, not that finished port.</p>
      </div>
    </main>
  );
}
