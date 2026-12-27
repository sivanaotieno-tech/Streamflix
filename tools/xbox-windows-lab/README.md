# Streamivio Xbox-to-Windows Compatibility Lab

This is a research scaffold for studying **lawful, user-owned x86-64 test programs** and designing host-side compatibility components. It is not a GTA VI port, does not load Xbox packages, and does not bypass DRM, signing, encryption, or platform security.

## Scope

- Define a clean pipeline: input inspection -> instruction decoding -> intermediate representation (IR) -> host code-generation backend.
- Keep platform services behind interfaces so a future, authorized implementation can provide file, threading, memory, and graphics services.
- Keep graphics translation separate from CPU translation. A Direct3D 12 backend is an interface boundary, not a completed shader translator.
- Refuse unsupported inputs rather than guessing at executable formats.

## Current status

The first milestone is architecture and build scaffolding. No Xbox executable loader, Xbox system-call implementation, shader translator, or native code emitter is included. Those require substantial engineering and must be developed against legally usable test material and documented interfaces.

## Build

Requires CMake 3.24+ and a C++20 compiler.

```powershell
cmake -S tools/xbox-windows-lab -B build/xbox-windows-lab
cmake --build build/xbox-windows-lab --config Release
```

Run the self-check:

```powershell
.uild\xbox-windows-lab\Release\streamivio-xbox-lab.exe --self-test
```

On single-configuration generators, the executable may be under the build directory directly.

## Milestones

1. [x] Establish component boundaries and buildable core.
2. [ ] Add a decoder for a documented, legally usable x86-64 test format.
3. [ ] Define a typed IR and validation passes.
4. [ ] Add a host code-generation backend for test programs.
5. [ ] Implement a Windows host-services layer.
6. [ ] Research documented graphics/shader translation paths.
7. [ ] Add conformance tests and performance measurements.

## Safety and compatibility

A console's x86-64 instruction set does not make its software automatically Windows-compatible. Console APIs, executable/container formats, memory assumptions, graphics services, shader formats, and security mechanisms are separate concerns. This project intentionally does not implement access-control circumvention or proprietary game-package extraction.
