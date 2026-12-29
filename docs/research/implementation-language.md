# Implementation language for the Pynkie compiler

Research for [issue #9](https://github.com/dfadler/pynkie/issues/9). It lays out trade-offs and does not choose.

Read on 2026-12-29. Nothing was installed, built or run: every figure below is the cited source's own claim, measured on its own code base, and none is a like-for-like comparison between languages. Rattle is covered in [its own note](https://github.com/dfadler/pynkie/blob/research/rattle/docs/research/rattle-as-host-language.md) and only summarised here.

## Summary

1. **The TypeScript requirement no longer favours any host language.** TypeScript 7.1 ships a programmatic API, but the compiler is a Go process and the API is a JavaScript client that talks to it [[ts71]]. Every candidate, Go included, reaches it across a process or WebAssembly boundary. For parsing TypeScript without the checker, Rust is the only candidate with production TypeScript parsers written in it (oxc, swc) [[oxc-parser]] [[swc-parser]]; the others reach tree-sitter's C library [[tree-sitter]].
2. **Compile speed has been reached in Rust, Go, OCaml, Haskell and Zig, and missed in JavaScript.** The published reasons the TypeScript team and esbuild give for leaving JavaScript are start-up cost and shared-memory parallelism [[ts-native]] [[esbuild-faq]]. That bears directly on self-hosting while Pynkie's only output target is JavaScript.
3. **Rust has the most ready-made parts for this exact design**: a query library for incremental checking (salsa), lossless syntax trees (rowan, cstree), a code generator written in Rust (Cranelift), and several npm-distributed tools to copy [[salsa]] [[rowan]] [[cranelift]] [[biome-pkg]]. Its documented cost is the compiler's own build time: Roc measured 3.4 s for an incremental rebuild of 354K lines on Rust 1.97, against 35 ms in Zig [[roc]].
4. **The only published evidence of AI agents building or porting a compiler-sized program is in Rust**: a 100,000-line C compiler written by agent teams, and a port of 535,496 lines of Zig to Rust in 11 days [[c-compiler]] [[bun-rust]]. Both come from Anthropic. No published evidence was found for OCaml, Haskell or Zig.
5. **Rattle cannot meet the distribution decision as it stands.** It builds on and targets x86-64 Linux only, so it cannot produce the per-platform binaries ADR 0005 requires [[rattle-note]].

## Constraints the recorded decisions impose

| # | Constraint | Source |
|---|---|---|
| C1 | Compile time is a requirement with a budget and benchmark corpus; editor actions on a large project count | Map, "Not yet specified" |
| C2 | One binary builds, checks, formats, tests and serves the editor; the compiler is a library the editor service shares; the language server answers on code that does not compile | Map, "Tooling shape" |
| C3 | The compiler installs from npm as a prebuilt binary per platform | ADR 0005 |
| C4 | A target-neutral middle stage with pluggable output targets, JavaScript first; later a native target producing one self-contained, cross-compiled artifact | ADR 0005 |
| C5 | A binding generator reads `.d.ts` through the TypeScript compiler as a tool dependency; a converter translates pure TypeScript to Pynkie | ADR 0005 |
| C6 | Two surface syntaxes over one shared tree; the formatter converts between them without loss | ADR 0004 |
| C7 | The compiler will be written largely by AI agents | Maintainer |
| C8 | Whether the compiler could later be written in Pynkie | Issue 9 |

## Comparison

Cells say what was found, with the source. "Not found" means this research found no such library or evidence, not that none exists.

| | Rust | Rattle | OCaml | Haskell | Zig | Go | TypeScript | Pynkie (after bootstrap) |
|---|---|---|---|---|---|---|---|---|
| **C1** Fast compilers written in it | oxc, Biome, swc, ty [[oxc-bench]] [[ty]] | Its own, with stated speed goals only [[rattle-readme]] | ReScript: watch-mode rebuilds in "two digits of milliseconds" [[rescript-intro]] | Elm: "Under two seconds for 50k lines" [[elm-019]] | Zig itself; Roc [[roc]] | esbuild; TypeScript 7, about 10x over the JavaScript version [[esbuild-faq]] [[ts-native]] | The old `tsc`, since replaced for speed [[ts-native]] | Limited by a JavaScript engine until a native target exists |
| **C1** Query or incremental library | salsa; rustc's query system [[salsa]] [[rustc-query]] | None (no package registry) [[rattle-note]] | `incremental` [[ocaml-incremental]] | rock [[rock]] | Not found | Not found | Not found | Would be written from scratch |
| **C1** Time to rebuild the compiler itself | 3.4 s incremental at 354K lines (Roc) [[roc]] | "about 45 minutes" for its own compiler [[rattle-note]] | Not sourced | Not sourced | 35 ms at 464K lines, x86-64 only (Roc) [[roc]] | Not sourced | No compile step needed to run | Whatever Pynkie's own budget is |
| **C2** Language-server library | tower-lsp [[tower-lsp]] | Not found | ocaml-lsp is written in OCaml [[ocaml-lsp]] | `lsp` [[haskell-lsp]] | ZLS is written in Zig [[zls]] | Not sourced | Not sourced | Would be written from scratch |
| **C3** npm precedent | Biome, oxlint, swc [[biome-pkg]] [[oxlint-pkg]] | None; x86-64 Linux only [[rattle-note]] | ReScript, four platform packages [[rescript-pkg]] | Elm's npm installer [[elm-npm]] | Not found | esbuild, TypeScript 7 [[esbuild-start]] [[ts71]] | Runs on the user's Node | A JavaScript bundle, or a native binary once the native target exists |
| **C3** Cross-compilation | Tier 1 hosts for macOS, Linux and Windows; cargo-zigbuild for linking [[rust-platforms]] [[cargo-zigbuild]] | None | Not sourced | Not sourced | "a first-class use case" [[zig-overview]] | `GOOS`/`GOARCH` [[esbuild-start]] | `deno compile --target` [[deno-compile]] | Depends on C4 |
| **C4** Code-generation libraries | Cranelift (in-process), LLVM via inkwell, QBE or C as text [[cranelift]] [[inkwell]] | FFI to C and Rust, each an axiom [[rattle-note]] | LLVM's own OCaml bindings; QBE or C as text [[llvm-ocaml]] | QBE or C as text; LLVM bindings not sourced | Its own LLVM bitcode writer and x86-64 backend [[roc]] [[zig-015]] | QBE or C as text; LLVM bindings not sourced | QBE or C as text | Whatever its foreign declarations reach |
| **C4** Loading an add-on target at run time | WebAssembly plugins (swc does this); rustc loads alternative backends [[swc-plugin]] [[rustc-backend]] | Not found | `Dynlink` loads native plugins [[ocaml-dynlink]] | Not sourced | Not found | `plugin` package: no Windows, same toolchain version required [[go-plugin]] | Dynamic `import()` | Dynamic `import()` on the JavaScript target |
| **C5** Driving the TypeScript compiler | Subprocess, or its WASI build in a WebAssembly runtime [[ts71]] | Cannot start a process [[rattle-note]] | Subprocess | Subprocess | Subprocess | Subprocess; the Go packages are `internal` [[tsgo-tree]] [[go-internal]] | In-language client: `typescript/sync` [[ts71]] | Through a foreign declaration to the same client |
| **C5** Parsing TypeScript in-process | oxc, swc, tree-sitter [[oxc-parser]] [[swc-parser]] [[tree-sitter]] | Via FFI to Rust or C | tree-sitter (third-party binding) [[tree-sitter]] | tree-sitter [[tree-sitter]] | tree-sitter [[tree-sitter]] | tree-sitter [[tree-sitter]] | `typescript/ast` [[ts71]] | Through foreign declarations |
| **C6** Lossless syntax-tree library | rowan, cstree, biome_rowan [[rowan]] [[cstree]] [[biome-rowan]] | Not found | Not found | ghc-exactprint, for GHC's own tree only [[ghc-exactprint]] | Not found | Not found | Not found | Would be written from scratch |
| **C7** Published agent evidence | Yes: two large projects, one benchmark [[c-compiler]] [[bun-rust]] [[swe-multi]] | None found | None found | None found | None found | In one benchmark [[swe-multi]] | In one benchmark [[swe-multi]] | None possible yet |
| **C8** Self-hosted today | Yes [[rust-bootstrap]] | Yes [[rattle-note]] | Not sourced | Not sourced | Yes [[zig-goodbye]] | Yes, since 1.5 [[go15]] | Was; now Go [[ts-native]] | The option under study |

## C1: compile speed

**What compilers in each language report.**

- **Go.** The TypeScript team's port to Go checks VS Code (1,505,000 lines) in 7.5 s against 77.8 s, with memory "roughly half" [[ts-native]]. esbuild attributes its speed first to being "written in Go" and compiled to native code, and to parallelism over shared memory [[esbuild-faq]].
- **Rust.** Oxc claims its parser is "at least 3x faster than swc and 5x faster than Biome", noting Biome builds a lossless tree, "which requires a lot more work" [[oxc-bench]]. Oxc's Rust port of the TypeScript compiler claims a 1.3 to 3.0 times speed-up over TypeScript 7.1 (the Go one) at default settings and 49 to 61% less peak memory [[tsrs]]. That is the vendor's benchmark on four projects.
- **Haskell.** Elm's compiler is Haskell [[elm-langs]] and reports "Under two seconds for 50k lines of code" [[elm-019]].
- **OCaml.** ReScript's compiler is OCaml [[rescript-langs]] and claims build times "one or two orders of magnitude faster than alternatives" [[rescript-intro]]. The claim has no figures attached.
- **Zig.** Zig 0.15 made its own x86-64 backend the default in Debug mode and built it to support incremental compilation [[zig-015]].
- **JavaScript.** esbuild's FAQ calls a command-line tool "a worst-case performance situation for a JIT-compiled language", since the engine re-parses the tool on every run, and says separate heaps per thread limit parallelism [[esbuild-faq]].

**Incremental and query-based architectures.** Salsa is "a generic framework for on-demand, incrementalized computation", modelled on rustc's query system [[salsa]] [[rustc-query]]. rust-analyzer uses it [[ra-arch]], and so does the Ruff and ty code base [[ruff-cargo]]; ty advertises "fine-grained incremental analysis designed for fast updates when editing files in an IDE" [[ty]]. In Haskell, rock is used by three compilers "to achieve incremental and query driven compiler architectures" [[rock]]. OCaml has Jane Street's `incremental` [[ocaml-incremental]]; no compiler built on it was found. No equivalent library was found for Go, Zig or TypeScript. TypeScript 7.1's API is built on immutable snapshots derived from earlier ones [[ts71]], which is the same idea implemented inside the compiler.

**The other compile time: building the compiler.** This matters to C7, because agents iterate by rebuilding. Roc's team rewrote 300,000 lines of Rust in Zig, citing as the first reason "Our cargo build times were a major pain point, even for incremental builds" [[roc]]. Their measurements:

| Roc compiler | Lines | Cold build | Incremental |
|---|---|---|---|
| Rust 1.85 | 354K | 32.4 s | 10.0 s |
| Rust 1.97 | 354K | 25.4 s | 3.4 s |
| Zig 0.17 | 464K | 32.1 s | 0.035 s |

Two qualifiers from the same post: Zig's incremental mode "only works on x86-64 CPUs right now", and a bug in stable Zig 0.16 breaks it on their code base, so they do not yet use it [[roc]]. On the Rust side, a Cranelift backend for debug builds exists on nightly and "has the potential to improve compilation times in debug mode" [[rustc-cranelift]]. Rattle states a goal of "10x faster debug builds than Rust" and under 100 ms incremental builds; these are goals, not measurements [[rattle-readme]].

## C2 and C3: one binary, distributed through npm

**The pattern.** A small JavaScript package lists one package per platform under `optionalDependencies`, and npm installs the one that matches.

| Tool | Written in | How it ships on npm |
|---|---|---|
| esbuild | Go | `@esbuild/<os>-<arch>` packages; cross-built with `GOOS`/`GOARCH`; a WebAssembly build as fallback [[esbuild-start]] |
| TypeScript 7 | Go | `npm install -D typescript`; a WASI build in `@typescript/typescript-wasip1-wasm` [[ts71]] |
| Biome | Rust | Ten `@biomejs/cli-*` packages including musl and Android [[biome-pkg]] |
| oxlint | Rust | napi-rs targets declared in `package.json` [[oxlint-pkg]] |
| ReScript | OCaml | `@rescript/darwin-arm64`, `linux-arm64`, `linux-x64`, `win32-x64` [[rescript-pkg]] |
| Elm | Haskell | An installer package that downloads the binary [[elm-npm]] |
| Gleam | Rust | Prebuilt binaries per platform on GitHub releases, plus a browser build [[gleam-release]]; no npm package was verified |

Every candidate that produces native code has a working precedent. The differences are in how the binaries get built:

- **Go and Zig** cross-compile from one machine with no extra toolchain [[esbuild-start]] [[zig-overview]].
- **Rust** has tier 1 host support for ARM64 and x86-64 macOS and Linux and for Windows [[rust-platforms]]; cargo-zigbuild uses Zig as the linker "for easier cross compiling" [[cargo-zigbuild]].
- **OCaml and Haskell**: no official cross-compilation guide was reached. ReScript publishes four platform packages where Biome publishes ten [[rescript-pkg]] [[biome-pkg]]; the reason was not sourced.
- **TypeScript** would not need a binary to run, but C3 asks for one. `deno compile` cross-compiles a self-contained executable [[deno-compile]], Node has single executable applications [[node-sea]], and Bun 1.5 says it "compiles TypeScript and JavaScript to machine code, ahead of time" [[bun-blog]].
- **Rattle** produces x86-64 Linux executables only [[rattle-note]].

**Compiler as a library the language server shares.** rust-analyzer keeps its syntax crate "completely independent from the rest of rust-analyzer" and layers salsa-based analysis and the server on top [[ra-arch]]. TypeScript 7 runs its command line, language server and API from one Go code base, and its WASI build runs "the `tsc` CLI or LSP server" [[ts71]]. Language-server protocol libraries exist for Rust [[tower-lsp]], Haskell [[haskell-lsp]] and OCaml [[ocaml-lsp]]; ZLS shows one written in Zig [[zls]].

## C4: output targets and a later native target

**Code-generation libraries.**

| Library | Written in | Reach | Notes |
|---|---|---|---|
| LLVM | C++ | Rust through inkwell, which supports LLVM 12 to 23 behind one feature flag per version [[inkwell]]; OCaml through bindings in LLVM's own tree [[llvm-ocaml]] | Roc: "Upgrading to new LLVM versions has been a major source of pain and lost time" [[roc]] |
| LLVM bitcode, written directly | Zig | Zig's compiler has a bitcode serializer independent of the C++ library; Roc reuses it and knows of no other [[roc]] | Avoids linking LLVM into the compiler |
| Cranelift | Rust | A Rust crate; x86-64, ARM64, s390x, riscv64 [[cranelift]] | Code generation "about an order of magnitude faster than an equivalent LLVM-based system"; output "~14% slower" in the cited paper [[cranelift]] |
| QBE | C | A separate program that reads a text format, so any language can use it; amd64 (Linux and macOS), arm64, riscv64 [[qbe]] | No Windows target is listed, which bears on "cross-compiled" |
| C as output | n/a | Any language can emit it | Zig bootstraps this way, compiling itself to C through WebAssembly [[zig-goodbye]] |

Only a Rust host can use Cranelift in-process. A text or bitcode boundary (QBE, C, LLVM bitcode) is open to every candidate, at the cost of shipping or requiring a second program. "One self-contained cross-compiled artifact" also needs a linker and platform libraries; Zig is the one candidate that ships libc for its targets [[zig-overview]], and Rust tools already borrow it for that [[cargo-zigbuild]].

**Compiled in, or loaded at run time?** This decides how an add-on output target is delivered.

- **Go**: the `plugin` package is "supported only on Linux, FreeBSD, and macOS", and crashes are likely unless host and plugin are built with "exactly the same version of the toolchain" [[go-plugin]].
- **OCaml**: `Dynlink` loads a native plugin file "and link[s] it with the running program" [[ocaml-dynlink]].
- **Rust**: swc loads plugins "built as a .wasm file" [[swc-plugin]]. rustc itself supports alternative code-generation backends (Cranelift, GCC) beside LLVM [[rustc-backend]].
- **TypeScript or Pynkie on JavaScript**: an add-on is an npm package loaded with dynamic `import()` [[mdn-import]].
- **Any language**: an add-on can be a separate executable that reads the middle stage's serialized form. This needs the middle stage to have a stable serialized form whichever language is chosen.

## C5: TypeScript as a tool dependency

**Verified.** "TypeScript 7.1 ships a new API that allows building powerful tools and utilities using our syntactic and semantic analyses" [[ts71]]. Its shape:

- Entry points are JavaScript modules: `typescript/sync`, `typescript/async`, `typescript/fs`, `typescript/ast`, `typescript/ast/is`, `typescript/ast/factory`, and an experimental `typescript/wasm` [[ts71]].
- `API` and `Program` objects must be disposed, because they live "between the Go and JavaScript runtimes" [[ts71]]. The compiler is not in the caller's process.
- `@typescript/typescript-wasip1-wasm` contains `lib/tsc.wasm`, which "can be consumed as a library and instantiated ... for API access" or run "using a WASI runtime like wasmtime, wasmer, or wazero". It is marked experimental [[ts71]].
- Fuller API documentation "is currently out for review" [[ts71]].

**What that means per host.**

- **TypeScript** (and Pynkie compiled to JavaScript) is the only host where the API is an ordinary import.
- **Go** gains nothing from sharing a language with `tsc`: the compiler's packages sit under `internal/` [[tsgo-tree]], which Go forbids other modules to import [[go-internal]].
- **Rust, OCaml, Haskell, Zig, Go** each either start a Node process that runs a small script against `typescript/sync`, or embed a WebAssembly runtime and load `tsc.wasm`. The binding generator then needs Node or the WASI package present on the user's machine, which is already implied by "tool dependency only" in ADR 0005.
- **Rattle** cannot start a process [[rattle-note]].

**A second route appeared this month.** Oxc released tsrs 7.1, "a Rust port of the TypeScript compiler and language server", on 2026-12-18, and its crates are on crates.io [[tsrs]] [[tsrs-crates]]. If those crates are usable as a library, a Rust host could read `.d.ts` files in-process. That was not verified, and it would swap Microsoft's compiler for a two-month-old port.

**Parsing TypeScript for the converter** needs syntax, not types.

| Parser | Written in | Reached from |
|---|---|---|
| oxc_parser | Rust | Rust directly [[oxc-parser]] |
| swc_ecma_parser | Rust | Rust directly, with its `typescript` feature [[swc-parser]] |
| tree-sitter-typescript | C | Official bindings for Rust, Go, Haskell, Zig and others; third-party for OCaml [[tree-sitter]] |
| TypeScript's own parser | Go | `typescript/ast` from JavaScript; otherwise the routes above [[ts71]] |

The converter's purity analysis needs types as well, so it leans on the same route as the binding generator.

## C6: two syntaxes over one tree, converted without loss

A formatter that converts between syntaxes has to carry comments and blank lines through a tree both parsers produce. The established design is the red-green tree from C#'s Roslyn, whose green tree is "immutable, persistent, has no parent references" [[roslyn]].

- **Rust** has it as libraries: rowan, "a library for lossless syntax trees" used by rust-analyzer [[rowan]]; cstree, a thread-safe variant [[cstree]]; and Biome's own fork [[biome-rowan]].
- **Haskell**: ghc-exactprint can "round trip any code" but is tied to GHC's tree [[ghc-exactprint]].
- **tree-sitter** produces concrete syntax trees and is reachable from most candidates [[tree-sitter]], but it is a parser generator with its own grammar format, and Pynkie's error-message rules may want hand-written parsers.
- **OCaml, Go, Zig, TypeScript**: no general-purpose lossless-tree library was found. The design is small enough to write by hand, which the "build effort is not a deciding cost" preference covers.

Oxc's benchmark page records the cost of this design: a parser that builds a lossless tree does "a lot more work" than one that builds a plain tree [[oxc-bench]]. That cost counts against C1 in any language.

## C7: how well AI coding agents work in each language

Published evidence found:

- **A compiler written by agents, in Rust.** Sixteen agents wrote "a Rust-based C compiler, from scratch", 100,000 lines, over nearly 2,000 sessions and just under $20,000, able to build a bootable Linux kernel. The author's own assessment: "The Rust code quality is reasonable, but is nowhere near the quality of what an expert Rust programmer might produce" [[c-compiler]].
- **A port by agents, into Rust.** Bun's 535,496 lines of Zig were ported to Rust with "about 50 dynamic workflows in Claude Code run continuously over the course of 11 days", checked by "a language-independent test suite with a million assertions" [[bun-rust]]. The post discloses that Bun is owned by Anthropic and used a pre-release model.
- **A benchmark with a per-language result.** SWE-bench Multilingual covers C, C++, Go, Java, JavaScript, TypeScript, PHP, Ruby and Rust. With one agent and one model (Claude 3.7 Sonnet) it found "Rust having the highest resolution rate and C/C++ the lowest", and its author warns that "it's hard to say what factors are most important" [[swe-multi]]. OCaml, Haskell and Zig are not in it.
- **An older code-generation benchmark.** MultiPL-E translated two Python benchmarks to 18 languages and found one 2022 model "matches or even exceeds its performance on Python for several other languages" [[multipl-e]]. It tests single functions, not agents.
- **A human rewrite for contrast.** Roc's Rust-to-Zig rewrite took 487 days, and its author notes Bun's "techniques ... wouldn't have worked in our case" because theirs was a redesign, not a port [[roc]].

What this does and does not show: both large projects are from one vendor, both chose Rust, and neither compared languages. They show that agents can carry a Rust project of this size. They say nothing about whether agents would do worse in OCaml, Haskell, Zig or Go. **No published evidence was found for agent performance in OCaml, Haskell or Zig, and none for Rattle** beyond its repository shipping instructions for AI tools [[rattle-note]].

One mechanism is worth naming without a study behind it: an agent's loop is edit, build, test, so the host language's rebuild time (the Roc table above) is paid on every step.

## C8: self-hosting

**What it took others.**

| Language | Route | Recorded cost |
|---|---|---|
| Go | The C compiler was machine-translated to Go for 1.5 [[go15]] | "Builds in Go 1.5 will be slower by a factor of about two" [[go15]] |
| Zig | A new compiler in Zig replaced 80,000 lines of C++; bootstrap is through a WebAssembly build converted to C [[zig-goodbye]] | Until the switch, "new Zig language features had to be implemented twice" [[zig-goodbye]] |
| Rust | Each release is built by the previous beta compiler [[rust-bootstrap]] | Zig's author names the downside: no building an arbitrary commit from source without the right prior binary [[zig-goodbye]] |
| Idris 2 | Written in Idris 2, bootstrapped from generated Scheme [[idris-faq]] | Not recorded |
| Lean 4 | Front end and compiler in Lean, with a checked-in `stage0` [[lean-bootstrap]] | Not recorded |
| Gren | Began as Haskell; "the new compiler is being written in Gren itself" [[gren]] | Not recorded |
| TypeScript | Self-hosted on JavaScript, then ported to Go | The port bought about 10x [[ts-native]] |

Elm, PureScript, ReScript and Gleam are not self-hosted: their compilers are Haskell, Haskell, OCaml and Rust [[elm-langs]] [[purs-langs]] [[rescript-langs]] [[gleam-langs]].

**What it buys.** Idris's team reports having "been able to take advantage of the type system to remove some significant sources of bugs" [[idris-faq]]. Zig's author would not give up "the improvements offered by the language" [[zig-goodbye]]. Gren expects that "it will be easier for the community to contribute" [[gren]]. For Pynkie it would also make the compiler the largest test of the language, the standard library and the compile-time budget.

**How it meets the compile-time budget.** Pynkie's first output target is JavaScript, so a self-hosted compiler first runs on a JavaScript engine. TypeScript is the documented case of a compiler leaving that position for speed [[ts-native]], and esbuild's FAQ gives the reasons [[esbuild-faq]]. Three routes keep self-hosting open without giving up C1:

1. **Wait for the native target.** Once C4's native target exists, the compiler compiles itself to a native binary. Self-hosting then depends on that target's code quality.
2. **Package the JavaScript build as an executable.** Bun 1.5's ahead-of-time compilation, `deno compile` or Node's single executables give one file per platform [[bun-blog]] [[deno-compile]] [[node-sea]]. Whether any of these removes the costs esbuild describes was not measured.
3. **Port with agents once the language is stable.** Go did a machine translation for 1.5 [[go15]]; Bun's port is the agent-era version [[bun-rust]]. Both relied on the old program as the specification, and Bun's on a large language-independent test suite. That argues for building Pynkie's test corpus so it does not depend on the host language.

A pure language as a compiler host is not new: Elm's and PureScript's compilers are Haskell. But Pynkie has no mutation in source (ADR 0002), so the arena and struct-of-arrays layouts that Roc and Zig credit for speed [[roc]] would have to come from the optimiser, not the programmer.

## Per-candidate notes

**Rust.** Meets every constraint with existing parts. Costs on record: build times [[roc]]; an ecosystem that "consistently assumes one global allocator", which Roc found at odds with per-module arenas [[roc]]; and, for tree-shaped compiler code, Roc's "about 1,200 uses of unsafe" in 300K lines [[roc]]. Answers on record: incremental rebuilds fell from 10.0 s to 3.4 s across twelve Rust releases [[roc]], and a Cranelift debug backend is on nightly [[rustc-cranelift]]. The repository already holds a placeholder Rust crate.

**Rattle.** From the earlier note: x86-64 Linux only for both the toolchain and its output, no package registry, no subprocesses, a four-to-six-hour bootstrap, and a README that says "Not maintained and not accepting contributions" [[rattle-note]]. It accepts `.rs` files in a Rust dialect, so a Rust compiler written in a common subset might later also build under Rattle for proofs; that is unverified [[rattle-note]]. On the maintainer's note that verification could be added to a Rust compiler: Rattle's own related-work file names Verus and Creusot as Rust verifiers [[rattle-note]]; their fit was not researched here either.

**OCaml.** A long record for compilers (ReScript's is 8.1 MB of OCaml [[rescript-langs]]), LLVM bindings maintained inside LLVM [[llvm-ocaml]], and native plugin loading [[ocaml-dynlink]]. Gaps found: no lossless-tree library, a third-party tree-sitter binding only [[tree-sitter]], no cross-compilation guide reached, and no agent evidence.

**Haskell.** Closest to Pynkie's own semantics, and Elm shows a Haskell compiler can be fast [[elm-019]]. It has a query library with compiler users [[rock]] and a language-server library [[haskell-lsp]]. Gaps found: cross-compilation and LLVM bindings were not sourced, and no agent evidence.

**Zig.** The fastest measured rebuild loop [[roc]], first-class cross-compilation with libc included [[zig-overview]], and code generation that does not link LLVM [[roc]] [[zig-015]]. Costs on record: the language is pre-1.0 (current release 0.18.0 [[zig-download]]) with "breaking language changes" between releases [[roc]]; incremental mode is x86-64 only [[roc]]; Roc "miss[es]" parametric and ad hoc polymorphism [[roc]]; and Bun's account of leaving Zig credits Rust's `Drop` with fixing several memory leaks [[bun-rust]]. No query, lossless-tree or TypeScript-parsing library was found beyond tree-sitter.

**Go.** Two of the fastest JavaScript-ecosystem tools are Go [[esbuild-faq]] [[ts-native]], and cross-compilation is one environment variable [[esbuild-start]]. The TypeScript team chose it for a port and said "many languages would be suitable in a ground-up rewrite situation" [[ts-why-go]]. Gaps found: no sum types or pattern matching in the language [[go-spec]], no query or lossless-tree library, a run-time plugin mechanism its own documentation warns against [[go-plugin]], and no library access to `tsc` [[go-internal]].

**TypeScript.** The only host where C5 is an import [[ts71]], and add-on targets are npm packages. It is the one candidate whose flagship compiler was moved off it for speed [[ts-native]], and the standing preference is that Pynkie is never bottlenecked by TypeScript. Since 7.0 the fast TypeScript compiler is itself a native binary, so a TypeScript-hosted Pynkie compiler would be type-checked quickly but still run on a JavaScript engine.

**Pynkie, after a bootstrap.** See C8. It needs a first compiler in another language whatever is chosen, so it changes the question from "which language" to "which language first, and how portable is what gets built in it". The portable assets are the test corpus, the error-message corpus, and a serialized middle stage.

**Others considered.** C# has the original lossless-tree design [[roslyn]] and Native AOT produces a self-contained executable per platform [[dotnet-aot]]; the TypeScript team was asked about it and chose Go [[ts-why-go]]. No stronger case than the listed candidates was found for it or for any other language. A split design is also on record: oxlint is Rust and keeps a JavaScript plugin interface [[oxlint-pkg]], and the TypeScript team "considered hybrid approaches" before porting [[ts-why-go]]. A Rust, Go or Zig core with a thin TypeScript helper for C5 is the same shape.

## What could not be sourced

- **Any like-for-like benchmark** of one compiler design implemented in several of these languages. Every speed figure here is from a different program.
- **OCaml cross-compilation.** The manual page tried returned nothing; the compiler's change log mentions cross-compilation fixes and a relocatable compiler, but no guide was read.
- **GHC cross-compilation.** The GHC wiki page was behind a bot check and was not read. Only the WebAssembly backend's documentation was reached.
- **LLVM bindings for Haskell and Go**, and whether `tsrs` crates are a supported library interface.
- **Language-server libraries for Go and TypeScript**, and any comparison of maturity between the ones listed.
- **Build time of an OCaml, Haskell or Go compiler's own source**, to set beside Roc's Rust and Zig figures.
- **Gleam's distribution and tooling shape.** Its website pages did not render for the fetcher; only the GitHub release assets and language statistics were verified. That it is one binary containing the build tool, formatter and language server is widely stated but not verified here.
- **How Elm's and ReScript's release binaries are built** for each platform.
- **Agent performance in OCaml, Haskell, Zig or Rattle.** No benchmark or project report was found. SWE-bench Multilingual's per-language figures were read as a chart description only; no numbers are quoted.
- **Whether packaging a JavaScript build as an executable** (Bun, Deno, Node) removes the start-up and parallelism costs esbuild describes.
- **Rust's original OCaml bootstrap** and OCaml's and Haskell's own self-hosting histories: not read this session, so not stated.
- **TypeScript 7.1's fuller API documentation**, which the announcement says is still out for review. The announcement and package are the reference for now.
- **Third-party claims about Zig incremental speed and Bun's port** beyond the two first-party posts cited. Secondary coverage disagreed on details and was not used.

One page addressed AI agents directly: the tsrs announcement carries a "Copy agent task" block telling an agent to install and run tsrs. It was read as page content and not acted on.

[ts71]: https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/
[ts-native]: https://devblogs.microsoft.com/typescript/typescript-native-port/
[ts-why-go]: https://github.com/microsoft/typescript-go/discussions/411
[tsgo-tree]: https://github.com/microsoft/typescript-go
[go-internal]: https://go.dev/doc/go1.4#internalpackages
[tsrs]: https://oxc.rs/blog/2026-12-18-tsrs-7-1
[tsrs-crates]: https://crates.io/crates/tsrs_core
[oxc-parser]: https://docs.rs/oxc_parser/latest/oxc_parser/
[oxc-bench]: https://oxc.rs/docs/guide/benchmarks
[swc-parser]: https://docs.rs/swc_ecma_parser/latest/swc_ecma_parser/
[swc-plugin]: https://swc.rs/docs/plugin/ecmascript/getting-started
[tree-sitter]: https://tree-sitter.github.io/tree-sitter/
[esbuild-faq]: https://esbuild.github.io/faq/
[esbuild-start]: https://esbuild.github.io/getting-started/
[biome-pkg]: https://github.com/biomejs/biome/blob/main/packages/@biomejs/biome/package.json
[biome-rowan]: https://github.com/biomejs/biome/tree/main/crates/biome_rowan
[oxlint-pkg]: https://github.com/oxc-project/oxc/blob/main/npm/oxlint/package.json
[rescript-pkg]: https://github.com/rescript-lang/rescript/blob/master/package.json
[rescript-intro]: https://rescript-lang.org/docs/manual/introduction
[rescript-langs]: https://api.github.com/repos/rescript-lang/rescript/languages
[elm-npm]: https://github.com/elm/compiler/blob/master/installers/npm/README.md
[elm-019]: https://elm-lang.org/news/small-assets-without-the-headache
[elm-langs]: https://api.github.com/repos/elm/compiler/languages
[purs-langs]: https://api.github.com/repos/purescript/purescript/languages
[gleam-langs]: https://api.github.com/repos/gleam-lang/gleam/languages
[gleam-release]: https://github.com/gleam-lang/gleam/releases/latest
[salsa]: https://github.com/salsa-rs/salsa
[rustc-query]: https://rustc-dev-guide.rust-lang.org/query.html
[rustc-backend]: https://rustc-dev-guide.rust-lang.org/backend/codegen.html
[rustc-cranelift]: https://github.com/rust-lang/rustc_codegen_cranelift
[rust-bootstrap]: https://rustc-dev-guide.rust-lang.org/building/bootstrapping/what-bootstrapping-does.html
[rust-platforms]: https://doc.rust-lang.org/rustc/platform-support.html
[ra-arch]: https://rust-analyzer.github.io/book/contributing/architecture.html
[ruff-cargo]: https://github.com/astral-sh/ruff/blob/main/Cargo.toml
[ty]: https://docs.astral.sh/ty/
[rowan]: https://github.com/rust-analyzer/rowan
[cstree]: https://github.com/domenicquirl/cstree
[tower-lsp]: https://github.com/ebkalderon/tower-lsp
[cargo-zigbuild]: https://github.com/rust-cross/cargo-zigbuild
[cranelift]: https://cranelift.dev/
[inkwell]: https://github.com/TheDan64/inkwell
[qbe]: https://c9x.me/compile/
[llvm-ocaml]: https://github.com/llvm/llvm-project/blob/main/llvm/bindings/ocaml/README.txt
[ocaml-dynlink]: https://ocaml.org/manual/5.4/api/Dynlink.html
[ocaml-incremental]: https://ocaml.org/p/incremental/latest
[ocaml-lsp]: https://github.com/ocaml/ocaml-lsp
[rock]: https://github.com/ollef/rock
[haskell-lsp]: https://hackage.haskell.org/package/lsp
[ghc-exactprint]: https://hackage.haskell.org/package/ghc-exactprint
[zig-overview]: https://ziglang.org/learn/overview/
[zig-goodbye]: https://ziglang.org/news/goodbye-cpp/
[zig-015]: https://ziglang.org/download/0.15.1/release-notes.html
[zig-download]: https://ziglang.org/download/
[zls]: https://github.com/zigtools/zls
[go15]: https://go.dev/doc/go1.5
[go-spec]: https://go.dev/ref/spec
[mdn-import]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import
[go-plugin]: https://pkg.go.dev/plugin
[roc]: https://rtfeldman.com/rust-to-zig
[bun-rust]: https://bun.com/blog/bun-in-rust
[bun-blog]: https://bun.com/blog
[deno-compile]: https://docs.deno.com/runtime/reference/cli/compile/
[node-sea]: https://nodejs.org/api/single-executable-applications.html
[c-compiler]: https://www.anthropic.com/engineering/building-c-compiler
[swe-multi]: https://www.swebench.com/multilingual.html
[multipl-e]: https://arxiv.org/abs/2208.08227
[idris-faq]: https://idris2.readthedocs.io/en/latest/faq/faq.html
[lean-bootstrap]: https://github.com/leanprover/lean4/blob/master/doc/dev/bootstrap.md
[gren]: https://gren-lang.org/news/240321_gren_in_gren
[roslyn]: https://ericlippert.com/2012/06/08/red-green-trees/
[dotnet-aot]: https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/
[rattle-note]: https://github.com/dfadler/pynkie/blob/research/rattle/docs/research/rattle-as-host-language.md
[rattle-readme]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/README.md
