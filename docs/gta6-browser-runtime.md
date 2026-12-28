# Streamivio Browser Game Runtime

This repository contains a browser-side WebAssembly host and a versioned engine ABI. It is a browser runtime foundation, not a GTA VI port and it does not execute Xbox Series packages.

## Implemented

- Browser WebAssembly loader with ABI v1 validation.
- WebGL2 RGBA frame presenter with memory-bound checks.
- Animation-frame scheduling and delta-time updates.
- Keyboard and Gamepad API input forwarding.
- C/C++ ABI header at public/streamivio-runtime/streamivio_wasm_abi.h.
- Runtime interface at /games/gta6/runtime.

## ABI v1 exports

A compatible module exports memory and the following functions:

- streamivio_abi_version() returns 1.
- streamivio_init(width, height) returns 0 on success.
- streamivio_resize(width, height).
- streamivio_update(delta_seconds).
- streamivio_render().
- streamivio_key(key_code, is_down).
- streamivio_gamepad_button(button_index, is_down).
- streamivio_gamepad_axis(axis_index, value).
- streamivio_shutdown().

The host provides imports in the streamivio namespace:

- host_log(level, pointer, length): UTF-8 message stored in exported WASM memory.
- host_time_ms(): monotonic browser time in milliseconds.
- host_present_rgba(pointer, width, height): presents tightly packed RGBA8 pixels from WASM memory through WebGL2. Dimensions are capped at 4096 by 4096 and memory bounds are checked.

The engine owns simulation and frame-buffer generation. The host owns browser lifecycle, input delivery, scheduling and GPU upload. The included header defines the C/C++ source contract for a wasm32 engine build.

## Build integration

A native engine cannot become a browser game by renaming its executable. An engine must be ported or built for wasm32 with the ABI above, and platform dependencies such as filesystem, threading, audio, networking, graphics, save data and platform services must be adapted to browser APIs. The engine renderer must produce RGBA8 frames and call host_present_rgba, or a future ABI revision must define a different GPU command interface.

## GTA VI status and blocker

The only supplied material is described as a CYBERLEEK Xbox build. It is not original engine source code and is not a WebAssembly module. Xbox executables depend on console-specific executable formats, APIs, graphics interfaces and platform services. Chrome cannot execute those binaries directly; WebAssembly does not automatically translate them.

The browser runtime can be developed and integrated, but the actual GTA VI game code and content cannot be produced from the Xbox package alone. This project does not bypass DRM, decrypt protected packages, or claim that a mock game is GTA VI. A real game integration requires authorized source code or an officially supported browser-compatible build and rights to use its assets.

## Route

Open /games/gta6/runtime inside Streamivio.
