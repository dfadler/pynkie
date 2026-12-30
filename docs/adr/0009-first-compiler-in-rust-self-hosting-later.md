# The first compiler is written in Rust, and a Pynkie-hosted compiler is a later goal

The first Pynkie compiler is written in Rust. Rust is the one candidate that meets every recorded constraint with parts that already exist: a query library for incremental checking, lossless syntax trees for the two syntaxes (ADR 0004), a code generator for a later native target (ADR 0005), production TypeScript parsers, and several compilers already distributed as prebuilt binaries through npm. The compiler will be written largely by AI coding agents, and the only published cases of agents building compiler-sized programs are in Rust.

A compiler written in Pynkie itself is a goal, taken up once the native output target exists. Until then a Pynkie-hosted compiler would run on a JavaScript engine, the position TypeScript's own compiler left for speed.

## Decisions

- **Layout.** One repository holding a Cargo workspace: the compiler as library crates, and one `pynkie` binary that builds, checks, formats, tests and serves the editor.
- **Architecture from the first slice.** The compiler is built around incremental queries and lossless syntax trees from the start. Both are hard to add later, and the formatter's conversion between syntaxes and the editor service depend on them.
- **Kept independent of Rust.** The test corpus, the error-message corpus and a serialized form of the target-neutral middle stage do not depend on the host language, so a later compiler in Pynkie can be checked against the first.
- **Reaching TypeScript.** TypeScript source is parsed in-process by a Rust parser. The TypeScript compiler runs as a separate process, and only when types are needed (the binding generator, ADR 0005).

## Considered Options

- **Rattle:** builds on and targets x86-64 Linux only, so it cannot produce the per-platform binaries ADR 0005 requires, and it cannot start a process. Verifying parts of a Rust compiler later stays possible and was not researched.
- **Zig:** the fastest measured rebuild loop and first-class cross-compilation, but pre-1.0 with breaking changes between releases, and no query, lossless-tree or TypeScript-parsing library was found.
- **Go:** fast compilers and trivial cross-compilation, but no sum types or pattern matching, and none of the libraries above.
- **OCaml and Haskell:** long records as compiler hosts and closest to Pynkie's semantics, but gaps in lossless trees and cross-compilation, and no published evidence of agents working at this scale.
- **TypeScript:** the only host where the TypeScript compiler is an import, but its own compiler was moved off it for speed, and Pynkie is never to be bottlenecked by TypeScript.
- **Self-hosting as early as possible:** makes the compiler the largest test of the language sooner, but ties the compile-time budget to a JavaScript engine.

## Consequences

- The compiler's own rebuild time is Rust's documented cost. One project measured 3.4 s for an incremental rebuild at 354K lines. Agents pay it on every edit, build and test step.
- Pynkie has no mutation in source (ADR 0002), so a Pynkie-hosted compiler gets its memory layouts from the optimiser, not the programmer. That is a requirement on the native target.
- Every candidate reaches the TypeScript compiler across a process boundary, so this choice costs nothing there.
- The placeholder `pynkie` crate becomes the workspace's binary crate.

Decided in [Implementation language](https://github.com/dfadler/pynkie/issues/9). Research: [implementation language for the Pynkie compiler](https://github.com/dfadler/pynkie/blob/research/implementation-language/docs/research/implementation-language.md) and [Rattle as a host language](https://github.com/dfadler/pynkie/blob/research/rattle/docs/research/rattle-as-host-language.md). The figures are those sources' own claims; nothing was built or measured for this decision.
