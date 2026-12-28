export type StreamivioRuntimeStatus = "loading" | "running" | "stopped";
type RuntimeExports = WebAssembly.Exports & {
  memory: WebAssembly.Memory;
  streamivio_abi_version: () => number;
  streamivio_init: (width: number, height: number) => number;
  streamivio_resize: (width: number, height: number) => void;
  streamivio_update: (deltaSeconds: number) => void;
  streamivio_render: () => void;
  streamivio_key: (keyCode: number, isDown: number) => void;
  streamivio_gamepad_button: (buttonIndex: number, isDown: number) => void;
  streamivio_gamepad_axis: (axisIndex: number, value: number) => void;
  streamivio_shutdown: () => void;
};
const VERTEX_SHADER = "#version 300 es\nprecision highp float;\nout vec2 uv;\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=vec2(p.x,1.0-p.y); gl_Position=vec4(p*2.0-1.0,0.0,1.0); }";
const FRAGMENT_SHADER = "#version 300 es\nprecision highp float;\nin vec2 uv;\nuniform sampler2D frameTexture;\nout vec4 outColor;\nvoid main(){ outColor=texture(frameTexture,uv); }";

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("WebGL could not allocate a shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || "Shader compilation failed.";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}
function createPresenter(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("WebGL 2 is required.");
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!program) throw new Error("WebGL could not allocate a program.");
  gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  gl.deleteShader(vertex); gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "WebGL program link failed.");
  const vao = gl.createVertexArray(), texture = gl.createTexture();
  if (!vao || !texture) throw new Error("WebGL could not allocate frame resources.");
  gl.bindVertexArray(vao); gl.useProgram(program); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program, "frameTexture"), 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  return {
    present(memory: WebAssembly.Memory, pointer: number, width: number, height: number) {
      if (![pointer,width,height].every(Number.isInteger) || pointer < 0 || width < 1 || height < 1 || width > 4096 || height > 4096) throw new Error("Invalid runtime frame coordinates or dimensions.");
      const length = width * height * 4;
      if (!Number.isSafeInteger(length) || pointer + length > memory.buffer.byteLength) throw new Error("Frame buffer exceeds WebAssembly memory.");
      const pixels = new Uint8Array(memory.buffer, pointer, length);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gl.deleteTexture(texture); gl.deleteVertexArray(vao); gl.deleteProgram(program); },
  };
}
export function createStreamivioWasmHost(canvas: HTMLCanvasElement) {
  let runtime: RuntimeExports | null = null, animationFrame = 0, previousTime = 0, running = false;
  const presenter = createPresenter(canvas);
  const imports = { streamivio: {
    host_log(level: number, pointer: number, length: number) {
      if (!runtime || pointer < 0 || length < 0 || pointer + length > runtime.memory.buffer.byteLength) return;
      const message = new TextDecoder().decode(new Uint8Array(runtime.memory.buffer, pointer, length));
      if (level >= 3) console.error("[Streamivio]", message); else if (level === 2) console.warn("[Streamivio]", message); else console.info("[Streamivio]", message);
    },
    host_time_ms: () => performance.now(),
    host_present_rgba(pointer: number, width: number, height: number) {
      if (!runtime) throw new Error("Frame submitted before runtime initialization.");
      presenter.present(runtime.memory, pointer, width, height);
    },
  }};
  function frame(time: number) {
    if (!running || !runtime) return;
    const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
    previousTime = time; runtime.streamivio_update(delta); runtime.streamivio_render();
    for (const pad of Array.from(navigator.getGamepads?.() ?? [])) {
      if (!pad) continue;
      pad.buttons.forEach((button,index) => runtime?.streamivio_gamepad_button(index,button.pressed?1:0));
      pad.axes.forEach((value,index) => runtime?.streamivio_gamepad_axis(index,value));
    }
    animationFrame = requestAnimationFrame(frame);
  }
  return {
    async load(bytes: ArrayBuffer) {
      const result = await WebAssembly.instantiate(bytes, imports), exports = result.instance.exports as RuntimeExports;
      const required = ["memory","streamivio_abi_version","streamivio_init","streamivio_resize","streamivio_update","streamivio_render","streamivio_key","streamivio_gamepad_button","streamivio_gamepad_axis","streamivio_shutdown"];
      const missing = required.filter(name => !(name in exports));
      if (missing.length) throw new Error("Missing ABI v1 exports: " + missing.join(", "));
      if (!(exports.memory instanceof WebAssembly.Memory)) throw new Error("Module must export WebAssembly memory as memory.");
      if (exports.streamivio_abi_version() !== 1) throw new Error("Unsupported runtime ABI. Expected version 1.");
      runtime = exports;
      const code = runtime.streamivio_init(Math.max(1,Math.min(4096,canvas.width)),Math.max(1,Math.min(4096,canvas.height)));
      if (code !== 0) { runtime = null; throw new Error("Runtime initialization failed with code " + code + "."); }
      return { exports: Object.keys(exports) };
    },
    start() { if (!runtime || running) return; running = true; previousTime = 0; animationFrame = requestAnimationFrame(frame); },
    resize(width: number,height: number) { runtime?.streamivio_resize(Math.max(1,Math.min(4096,Math.round(width))),Math.max(1,Math.min(4096,Math.round(height)))); },
    key(keyCode: number,isDown: boolean) { runtime?.streamivio_key(keyCode,isDown?1:0); },
    stop() { running=false; cancelAnimationFrame(animationFrame); if(runtime) runtime.streamivio_shutdown(); runtime=null; presenter.dispose(); },
  };
}
