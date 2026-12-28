# Streamivio Browser Runtime Foundation

This is a clean browser-host prototype for investigating a lawful, source-level port. It is not a GTA VI port and does not execute Xbox packages.

## Current scope

- WebAssembly module loading in the browser.
- WebGL 2 host-context creation.
- WebGPU capability detection.
- Browser gamepad connection detection.
- A runtime lab route at `/games/gta6/runtime`.

## Why an Xbox build does not load here

Xbox Series executables use a console-specific executable format, platform APIs, graphics interfaces, storage and security systems. A browser accepts web technologies such as WebAssembly, JavaScript, WebGL and WebGPU. Renaming an Xbox executable to `.wasm` or placing it in an iframe does not translate its instructions or platform dependencies.

## Required engineering work for a real port

1. Obtain authorized game source code or a permitted development build and asset set. Do not use leaked, encrypted or access-controlled retail packages as a substitute for source.
2. Establish the original engine's build system, CPU assumptions, memory model, threading model and platform-service dependencies.
3. Port or replace platform abstractions for files, networking, input, audio, jobs, timers and save data.
4. Implement a renderer backend for WebGPU/WebGL and translate shader, resource and synchronization behavior.
5. Compile supported game code to WebAssembly with SIMD and pthread support where practical; use workers and shared memory only where browser isolation requirements permit.
6. Build a streaming asset pipeline with IndexedDB/OPFS, compression, range loading and explicit storage budgets.
7. Profile memory, CPU and GPU usage on target browsers and hardware. A full modern console open-world title is far beyond what a small compatibility shim can deliver.

## Module interface

The current lab accepts a standalone WASM module for host smoke-testing. It provides minimal `env` and `wasi_snapshot_preview1` imports. It is not yet an engine ABI and does not provide an Xbox API compatibility layer. Future runtime modules should define an explicit versioned interface for initialization, frame updates, input, audio, filesystem access and orderly shutdown before integration.

## Route

Open `/games/gta6/runtime` inside Streamivio.
