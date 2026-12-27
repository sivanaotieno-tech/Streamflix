# Streamivio Xbox-to-Windows Compatibility Lab

Research scaffold for studying lawful, user-authored x86-64 snippets and host-side compatibility architecture. This is not a GTA VI port, does not load Xbox packages, and does not bypass DRM, signing, encryption, or platform security.

## Current implementation

- C++23 / CMake project.
- Typed program, basic-block, and instruction structures.
- Fail-closed educational decoder for a tiny, explicitly enumerated subset: NOP, RET, INT3, MOV r64/imm64, and short JMP.
- Self-tests for supported instructions and unsupported-opcode rejection.
- CI workflow configured for Windows and Linux builds.

## Build

Requires CMake 3.24+ and a C++23 compiler.

```powershell
cmake -S tools/xbox-windows-lab -B build/xbox-windows-lab
cmake --build build/xbox-windows-lab --config Release
.\build\xbox-windows-lab\Release\streamivio-xbox-lab.exe --self-test
```

On single-configuration generators, the executable may be directly under the build directory.

## Not implemented

This is not a production emulator or static recompiler. It has no general x86-64 decoder, control-flow recovery, IR optimizer, native code emitter, executable loader, Xbox system-call layer, console filesystem implementation, shader translator, DirectX 12 renderer, audio/input runtime, or game compatibility. The tiny decoder intentionally rejects nearly all instructions.

## Roadmap

1. [x] Component boundaries and build scaffolding.
2. [x] Bounded x86-64 educational decoder and fail-closed tests.
3. [ ] Adopt a mature, appropriately licensed decoder for broader analysis of permitted test programs.
4. [ ] Typed IR validation, control-flow graph, and data-flow analysis.
5. [ ] Host code-generation backend for small test programs.
6. [ ] Windows host-services abstraction and conformance suite.
7. [ ] Documented graphics/shader interoperability research.
8. [ ] Performance and compatibility testing on lawful test applications.

## Technical note

Xbox Series X|S sharing an x86-64 instruction-set family with desktop CPUs does not make console software directly Windows-compatible. Executable/container formats, system services, memory and scheduling assumptions, graphics APIs, shaders, storage, and security are separate engineering problems. No proprietary game assets or leaked packages are required or accepted by this lab.
