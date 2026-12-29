# Rattle as a host language for the Pynkie compiler

Research for [issue #12](https://github.com/dfadler/pynkie/issues/12). It lays out trade-offs against Rust and does not choose.

Read on 2026-12-28 from [anthropics/rattle](https://github.com/anthropics/rattle) at commit `3237c14` ("Initial release", the only commit) and from [rattlelang.net](https://rattlelang.net/), an unofficial guide. Nothing was cloned, built or run, so every number about Rattle below is the repository's own claim. Repo links are pinned to that commit.

## Summary

1. Rattle builds and runs only on x86-64 Linux with AVX2, and the programs it produces are x86-64 Linux executables only. The maintainer's Mac is arm64, so there is no native route for either the toolchain or the resulting compiler.
2. As a language it has what a compiler needs: files, strings, collections, `Result`, pattern matching, a `#[test]` runner, and FFI to C and Rust. It has no package registry, no procedural macros, no way to start a process and no line-level debug information.
3. Proofs are optional and graded. A "Rust dialect" gives memory safety with no proof work; full correctness is expensive: the repo's own verified compiler for a three-constructor expression language has about 16 times as many bytes of specs and proofs as of code.
4. There is no installer or binary release. The compiler is bootstrapped from source in four to six hours on 12 cores with 32 GiB, and builds are driven by Bazel.
5. The README says "Not maintained and not accepting contributions", the repo has one commit, no releases and no merged pull requests, and its threat model lists open soundness holes and front-end miscompilations. The license is Apache-2.0.

## Comparison

| Ticket bullet | Rust | Rattle |
|---|---|---|
| Host platforms | Tier 1 hosts include `aarch64-apple-darwin`, Linux and Windows [[rust-platforms]] | x86-64 Linux with AVX2 only [[rattle-readme]] |
| Output targets | Many, including Wasm targets at tier 2 [[rust-platforms]] | x86-64 Linux only, no glibc [[readme]] |
| On an arm64 Mac | Install with rustup [[rust-install]] | An x86-64 Linux machine or VM; no documented macOS route |
| Files, strings, collections | `std` [[rust-std]] | `std` modelled on Rust's, with gaps [[std-readme]] [[guide]] |
| Error handling | `Result`, `?`, panics that unwind by default [[rust-errors]] | `Result`; a panic aborts with `SIGILL`, no unwinding, no backtrace frames [[guide]] [[std-readme]] |
| Packages and modules | Cargo and registries such as crates.io [[rust-registries]] | Rust-style modules and crates; Bazel only, no registry, no build scripts [[guide]] [[readme]] |
| Macros | Declarative and procedural | Declarative only; no procedural macros [[guide]] |
| Test runner | `cargo test` [[rust-test]] | `#[test]` through a Bazel `rattle_test` rule; tests are proved as well as run [[runner]] |
| FFI | C ABI [[rust-ffi]] | C and Rust, each foreign contract taken as an axiom [[ffi]] |
| Contracts and proofs | None in the language | `requires`/`ensures` in AnTT, checked at build time [[guide]] |
| Toolchain setup | Prebuilt binaries via rustup [[rust-install]] | Bootstrap from source, 4 to 6 hours, 32 GiB [[rattle-readme]] |
| Error messages | Not compared here | Rust-shaped for type errors; panics often carry no message or location [[errors-sample]] [[runner]] |
| Maintenance | Regular stable releases [[rust-releases]] | "Not maintained and not accepting contributions" [[readme]] |
| License | MIT or Apache-2.0 [[rust-license]] | Apache-2.0, with per-folder exceptions [[readme]] |
| Reaching other users | Native binaries per platform, or Wasm | x86-64 Linux binary only; everyone else needs a VM, container or emulator |

## Platforms, and what a macOS developer has to do

**What it builds on and targets.** "Rattle only supports x86-64 Linux" [[rattle-readme]]. The root README is narrower still: "We currently only support x86-64 Linux with no glibc", and lists more targets as an open question [[readme]]. The threat model assumes an x86-64-v3 processor and a kernel that behaves as Linux 6.18 intends [[threat]]. A crate can declare `#![targets("x86_64-linux")]`, and "that is the only target so far" [[reference]].

**Requirements.** To use it: "x86-64 Linux with AVX2, 16 GiB of memory, about 10 GB of disk, network access, gcc, and Bazelisk installed as `bazel`". To build the compiler: rustup, Bash 4.4 or later, GNU coreutils 8.31 or later, 32 GiB of memory, and four to six hours on 12 cores [[rattle-readme]]. The full test suite wants 100 GB of disk [[rattle-readme]].

**On the maintainer's Mac.** This machine reports `arm64` (`uname -m`, run locally). The repo documents no macOS route. A request for macOS support is open as [anthropics/rattle#48](https://github.com/anthropics/rattle/issues/48) with no reply from a repository member. In practice a macOS developer needs an x86-64 Linux environment with AVX2 for both steps: building the Rattle toolchain, and then every edit-build-run cycle of the Pynkie compiler, because the compiler's own output binary is also x86-64 Linux. On Apple Silicon that means a remote x86-64 Linux machine or an emulated x86-64 Linux VM. Whether emulation provides AVX2 and can finish the bootstrap is not verified (see "Not verified").

AnTT, the proof assistant that Rattle is bootstrapped from, is a Rust program, but its README says "We have only extensively tested AnTT on x86-64 Linux and can't vouch for compilation on other targets" [[antt-readme]].

## What a compiler needs from its host language

The guide's opening claim is that Rattle "should feel familiar if you know Rust": ownership, borrows, "structs, enums, pattern matching, generics, traits, closures and `async`" [[guide]]. The README says its "syntax, type system, MIR, and standard library all follow Rust's" [[readme]].

| Need | Present? | Notes |
|---|---|---|
| File handling | Yes | `std` has `fs`, `io`, `path`, `env` [[std-readme]]. Reading arguments and exiting with a status are supported; `Args::next` may panic by contract [[std-readme]]. |
| String handling | Yes | `String`, `&str`, `chars()`, `format!`, `to_string` are used in the repo's first programs and demo [[guide]] [[exprc]]. `str` is not a type; `&str` is a two-word library struct, which changes method lookup in edge cases [[guide]] [[dialect]]. |
| Data structures | Yes | `Vec`, `VecDeque`, `LinkedList`, `HashMap`, `HashSet`, `BTreeMap`, `BTreeSet`, `BinaryHeap`, `Box`, `Rc`, `Arc` [[std-readme]]. `HashMap::new()` uses a fixed seed [[std-readme]]. |
| Error handling | Yes | `Option`, `Result`, an `Error` trait. A panic aborts the process with `SIGILL` and runs no destructors; a stack overflow kills it silently with `SIGTRAP` [[guide]]. `catch_unwind` never returns `Err`, and a `Backtrace` has no frames [[std-readme]]. |
| Standard library | Partly | "The library has most of the usual types, but it lacks their rarer methods and can't start a process" [[guide]]. "There is no `Command`" [[std-readme]]. |
| Module system | Yes | Rust-style `mod`, crates with `src/main.rt` or `src/lib.rt`, one Bazel rule per crate [[reference]]. |
| Package system | No | "We also don't have procedural macros, build scripts or a package manager" [[guide]]. "Rattle currently assumes a monorepo-like setup driven by Bazel and doesn't provide any package registry" [[readme]]. A crate outside the Rattle tree depends on a local Rattle checkout through `local_path_override` [[outside]]. |
| Test runner | Yes | `#[test]`, `#[should_panic]`, `#[ignore]`, each test in its own process, run by `bazel test` through `rattle_test` [[runner]]. Outside an unconfined crate, `panic!` and assertions carry no message, so "a failed `assert_eq!` shows no place or values" [[runner]]. |
| FFI | Yes | `extern "C"` imports, callbacks and exports, and `extern "Rust"` blocks that call into Rust crates with opaque types and a restricted set of parameter types [[ffi]]. "Calling a foreign function takes its contract as an axiom, and no theorem covers the resulting executable" [[guide]]. |
| Formatter | Yes | `bazel run //tools/format/cli:rattle_format` [[format]]. |
| Debugging | Weak | "Executables have function names but no line or unwind tables" [[guide]]. |
| Editor support | Partly | AnTT ships grammars and `antt lsp` [[antt-readme]]. No language server for `.rt` files was found in the docs read. |

Three consequences for a compiler specifically:

- **No third-party crates.** Anything Pynkie would take from crates.io in Rust (argument parsing, diagnostics rendering, a parser library, serialization) has to be written by hand, vendored and ported, or reached through `extern "Rust"`. The FFI route links the image with Rust's toolchain and drops the executable-level theorem [[ffi]].
- **No subprocesses.** A compiler that wants to shell out to another tool cannot, since "the logic doesn't allow its calls" [[std-readme]].
- **The Rust dialect is the easy entry.** A `.rs` file or `#![dialect(Rust)]` makes overflow and bad indices panic instead of needing proofs, and such code is proved memory safe with no contracts [[guide]] [[dialect]]. The repo's 26 "first programs" are "ordinary programs" whose "only edit is each one's first line" [[first-programs]]. The dialect differs from Rust in documented ways, including a long list of method-lookup "gotchas" where "a call takes the first method that fits ... and nothing warns of it yet" [[dialect]].

On the Rust side, the same needs are met by `std` [[rust-std]], Cargo's module and package system [[rust-modules]] [[rust-registries]], `cargo test` [[rust-test]] and the C FFI [[rust-ffi]].

## What contracts and proofs would buy, and what they cost

**What exists.** A function can carry `requires` and `ensures` clauses and the attributes `#[never_panics]` and `#[total]` (no panic, and terminates) [[guide]]. Assuming the trusted base is correct, a verified executable "has no undefined behavior, for any input and any thread schedule", "meets `main`'s contract", and terminates if `main` is total [[threat]]. It can still abort by running out of stack or heap [[threat]].

**Three levels a compiler could aim at.**

| Level | What it would mean for Pynkie | Proof effort |
|---|---|---|
| Rust dialect, no contracts | Memory safety. The compiler may still "panic, run forever or print the wrong answer" [[guide]]. | None for most safe code; the compiler "can't generate proofs for some safe code" [[guide]]. |
| `#[never_panics]` or `#[total]` on passes | The compiler does not crash and (if total) terminates on every input. Operators then become proof obligations: no overflow, index in bounds, and so on [[guide]]. | Loop invariants and termination measures in AnTT, plus goals the default tactic leaves open [[guide]]. The repo's own workflow notes say to "expect twenty runs or more" [[skill]]. |
| Functional contracts | A stated theorem, such as "the output means what the source means" or "the type checker accepts exactly what the spec accepts". | Large; see the demo below. Needs a formal semantics for both the source and the target language. |

**The repo's verified-compiler demo (`rattle/examples/exprc`).** It compiles "arithmetic and bitwise operations over 64-bit integers" to an x86 Linux executable. The source language's meaning is given by an interpreter, and the theorem is the contract of `compile`: `ensures { Prints result (twin.interpret expr) }`, so the emitted file prints what the interpreter returns. The crate is `#![total]`, so `compile` "is additionally proven to terminate and to never panic" [[exprc]]. What it shows about cost:

- Sizes from the GitHub tree API at this commit: `src/` 20.6 KB of Rattle; `specs/` 18.8 KB, `proofs/` 161 KB and `logic/` 164 KB of AnTT. That is roughly 16 bytes of specification and proof per byte of code, for a language whose AST has three constructors [[exprc-tree]].
- Contracts cannot call Rattle functions, so each function a contract mentions needs a hand-written AnTT "twin". The README says "We admit that this duplication is a little ugly" [[exprc]].
- The demo's own parser and command-line driver are "proven memory-safe, but has no functional contracts" [[exprc]]. So even the showcase verifies the back half only.
- Its target semantics come from the repo's x86 and Linux model [[exprc]]. Pynkie's target is not x86 machine code, and no model of a JavaScript or TypeScript target was found in the repo, so a comparable end-to-end theorem would need Pynkie to supply that semantics itself.

**The Rattle compiler as a second data point.** Its backend is verified, but "the front end, which lowers source to MIR, is proven memory safe apart from its calls into AnTT, but we trust it to be correct" [[rattle-readme]]. The parts of a compiler that Pynkie mostly consists of (parsing, name resolution, type checking, lowering) are the parts Rattle's authors did not functionally verify in their own compiler.

**Limits on what proofs can say today.** "Most of [the library] doesn't have functional contracts yet. For example, you can't prove anything that depends on what some iterators yield" [[guide]]. "For some valid functions it generates a proof that doesn't check", and large functions "can also exceed AnTT's step limit" [[guide]]. A contract "can say less than it appears to, without any warning" [[threat]]. The README lists "contract legibility" for readers who do not know AnTT as an open question [[readme]].

**Compared with Rust.** Safe Rust already rules out undefined behaviour [[rust-ub]], so the first level buys little over writing the compiler in safe Rust. The second and third levels have no equivalent in the Rust language itself. Third-party verifiers for Rust exist, and Rattle's related-work file mentions Verus and Creusot [[related]], but they were not evaluated for this ticket.

## Toolchain setup, build times and error messages

**Setup.** There are no releases or tags on the repository (GitHub API, 2026-12-28), so no prebuilt compiler. `./bootstrap.sh` builds AnTT with Cargo, uses AnTT to build a first compiler, then rebuilds the compiler with itself four times; "a healthy run can be silent for an hour" [[rattle-readme]]. AnTT pins a Rust nightly and its own build "takes about 15 minutes and 9 GiB of memory" [[antt-readme]]. The repo's agent notes repeat that the build "takes hours" [[agents]]. Rust, by contrast, is installed from prebuilt binaries with rustup [[rust-install]].

**Build system.** Bazel, with `rattle_binary`, `rattle_library` and `rattle_test` rules [[reference]]. `rattle build --unproved` "works without Bazel, and supports `--incremental` and `--watch`" but gives no guarantees: in such builds "even safe code can corrupt memory" [[guide]] [[rattle-readme]].

**Build times, as claimed.** Goals, not measurements: "10x faster debug builds than Rust" and "less than 100ms from an edit to a binary in incremental mode" [[readme]]. Measured claims: the first build "checks the logic and standard library, which takes about 5 minutes on 12 cores"; rebuilding the compiler from an existing one takes "about 45 minutes" [[rattle-readme]]. A proved build "verifies the whole crate again after each edit"; `bazel run //PACKAGE:NAME.dev` rechecks only what changed but "gives no verdict" [[guide]] [[reference]]. The repo's own proofs peak at about 14 GiB of memory [[threat-details]]. No build-time figures for a program the size of a compiler front end were found.

**Error messages.** The repo's expected-output files show Rust-style diagnostics with a message, file, line, column and a caret span, for example:

```
error: this is assigned while it is borrowed
  --> patterns.rt:22:9
note: the borrow is at patterns.rt:21:12
```

[[errors-sample]] (abridged). For proofs, "the build prints each open goal along with what is known at that point in the code", and `?` in a proof prints what is needed there [[guide]]. Clauses and proofs are AnTT, a separate language with its own syntax and imports [[guide]]. At run time the picture is weaker: no line tables, no backtrace frames, and assertion failures without values outside the Rust dialect [[guide]] [[std-readme]] [[runner]]. There are "no lints" [[dialect]].

## Maintenance status, license and what "research preview" means

**Status.** The README's first line: "Research preview. Not maintained and not accepting contributions." It adds a warning that "Rattle is not security audited", and says "AnTT and Rattle both have known holes, and there may be more. Please do not use either for production use cases" [[readme]]. GitHub on 2026-12-28 shows one commit dated 2026-12-17, no releases, no tags, zero merged pull requests, 465 open and 22 closed issues, and the repository is not archived.

**License.** "The code is under the Apache License 2.0, except where a folder's `NOTICE` or license file says otherwise" [[readme]]. The bootstrap folder carries separate musl and libunwind license files [[bootstrap]]. Rust is dual-licensed MIT and Apache-2.0 [[rust-license]]. Apache-2.0 permits forking, so the code stays available whatever happens upstream.

**What depending on it means.**

- **No fixes should be expected.** The threat model says of known bugs that "some are still open and unlisted, and since every search has found something, you should expect more" [[threat]].
- **The front end miscompiles silently.** It "silently miscompiles some programs, for example by picking a different method than you would expect" [[threat]]; the details file lists over fifty known cases [[threat-details]].
- **The proof checker is new.** "Its kernel and elaborator are new, and no person has read the kernel line by line" [[threat]]. The details file reports proofs of false found after the kernel landed [[threat-details]].
- **No language stability promise was found.** Some syntax is marked provisional, such as `extern "Rattle"` blocks [[ffi]]. Rust documents a stability policy for its stable channel [[rust-releases]].
- **Pynkie would own its toolchain.** Any bug that blocks Pynkie would be worked around or fixed in a private fork of a compiler whose bootstrap takes hours and whose compiler sources are themselves Rattle plus AnTT proofs.
- **The guarantees are conditional.** "Rattle makes no guarantees for a program that's built without proofs" [[readme]], and with foreign code "one false axiom voids every guarantee, including memory safety" [[threat]].

## How the resulting compiler would reach users not on x86-64 Linux

A Pynkie compiler written in Rattle is an x86-64 Linux executable that needs AVX2-class hardware (x86-64-v3) [[threat]]. The repo offers no other output: no macOS, Windows, ARM or WebAssembly target, and "more targets" is an open question [[readme]]. The options for other users all sit outside Rattle:

| Route | What the user needs | Caveat |
|---|---|---|
| Native | An x86-64 Linux machine | Excludes macOS, Windows and ARM Linux users |
| Container or VM | Docker or a VM, with x86-64 emulation on ARM hosts | Emulation speed and AVX2 support not verified; adds a heavy dependency to a language toolchain |
| WSL2 on Windows | x86-64 Windows with WSL2 | Claimed by rattlelang.net [[site-install]]; not verified |
| Hosted | A server or CI runner that runs the compiler | Not a local tool; editor integration would go over the network |
| Second implementation | A port of the compiler to another language | Two compilers to keep in step |

For comparison, Rust's tier 1 host platforms include `aarch64-apple-darwin`, `x86_64-pc-windows-msvc` and x86-64 and ARM64 Linux, and `wasm32-unknown-unknown` is a tier 2 target [[rust-platforms]]. A Rust-hosted compiler can therefore ship a native binary per platform or a single Wasm build.

One hedge exists in principle: Rattle accepts `.rs` files in its Rust dialect [[dialect]], so a compiler written in a common subset might build with both `rustc` (for distribution) and Rattle (for proofs). The README lists incremental adoption "within an existing Rust crate graph" as an open question [[readme]], and whether one source tree can satisfy both compilers was not verified.

## Where rattlelang.net and the repo differ

No contradiction was found on the points this ticket depends on: x86-64 Linux only, self-hosted, unmaintained research preview and Apache-2.0 all match the READMEs. The differences are of detail and provenance:

- The site says "Apache-2.0" flatly; the README adds "except where a folder's `NOTICE` or license file says otherwise" [[readme]].
- The site's requirements table omits the 100 GB of disk the README asks for when running the test suite [[rattle-readme]].
- The site's "hello world" is the site's own, as it says; the repo has none.
- The site's ecosystem page lists community editors, package managers and a macOS port thread. None of that is in the repo, and none was checked here. That page dates its own checks "29 December 2026", a day after this research was done.
- No text addressed to an AI was found in the fetched site pages or repo files. The repo's `AGENTS.md` and `skills/` are openly labelled instructions for AI coding tools; they were read as documentation only.

## Not verified

- Anything that requires building or running Rattle: every build time, memory figure and performance claim above is quoted, not measured.
- Whether an emulated x86-64 Linux VM on an arm64 Mac provides AVX2 and can complete the bootstrap or a normal edit-build cycle at usable speed.
- The "10x faster debug builds" and "under 100 ms" figures, which the README states as goals.
- What open-goal output looks like in practice, and how long proofs take for compiler-shaped code. Only type-error samples were read.
- Whether a `.rt` language server exists. None was found, but the file listing fetched from GitHub was truncated, so the search was not exhaustive.
- Whether Rust-dialect source can also be compiled unchanged by `rustc`.
- Community claims on rattlelang.net: macOS ports in issue #48, package managers and registries, WSL2 working, and the third-party "parser bugs" report (a secondary summary; the original post was not read).
- Whether Anthropic intends any further release. The only evidence is the README's statement and the absence of activity since 2026-12-17.
- The size of Rattle's own compiler and the ratio of proof to code in it.
- What Pynkie's compiler emits. This note assumes JavaScript or TypeScript; the ticket does not say.

## Implications for Pynkie

These are trade-offs for the implementation-language ticket (#9) to weigh.

**What choosing Rattle would give.**
- A Rust-like language in which the compiler could be proved never to panic and always to terminate, and, with much more work, proved correct against a stated semantics. Rust has no built-in equivalent.
- A graded path: start in the Rust dialect with no proofs, then add contracts file by file [[reference]].
- A direct fit with the maintainer's interest, and a worked example of a verified compiler to follow [[exprc]].

**What it would cost.**
- **Development environment.** Every build and run happens on x86-64 Linux, not on the maintainer's arm64 Mac, after a multi-hour bootstrap on a 32 GiB machine.
- **Distribution.** The finished compiler runs only on x86-64 Linux. For a language aimed at TypeScript users, most of whom are on macOS and Windows, that needs a container, a hosted service or a second implementation.
- **Ecosystem.** No packages, no procedural macros, no subprocesses, weak debugging. Everything is hand-written or reached through axiom-carrying FFI.
- **Risk.** An unmaintained toolchain with documented miscompilations and soundness holes. Pynkie would carry any fix itself.
- **Proof effort.** The demo's ratio suggests full correctness proofs would dominate the project's effort, and Pynkie would first need a formal semantics of its own source and target.

**Questions the decision turns on.**
1. Is a locally installable compiler on macOS and Windows a requirement for Pynkie's first users? If yes, Rattle alone cannot meet it.
2. Which proof level is actually wanted? If it is memory safety only, safe Rust already provides it. If it is "never panics" or full correctness, Rust offers nothing built in.
3. Is the maintainer willing to develop on a remote or emulated x86-64 Linux machine?
4. Is the goal a shipped compiler or an exploration of verified compilation? The costs above weigh very differently against each.
5. Would a split be acceptable, such as a Rust compiler now with a verified core in Rattle later, or a common Rust subset built by both? The second is unverified.

The repository currently holds a placeholder Rust crate (`Cargo.toml`, `src/`), so choosing Rust continues what is there and choosing Rattle replaces it with a Bazel layout.

[readme]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/README.md
[agents]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/AGENTS.md
[rattle-readme]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md
[guide]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/GUIDE.md
[reference]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/REFERENCE.md
[threat]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/THREAT_MODEL.md
[threat-details]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/THREAT_MODEL_DETAILS.md
[bootstrap]: https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/bootstrap
[std-readme]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/library/std/README.md
[runner]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/tests/runner/README.md
[dialect]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/tests/dialect/README.md
[first-programs]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/tests/first_programs/README.md
[outside]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/tests/outside/MODULE.bazel
[ffi]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/compiler/backend/abi/ffi/README.md
[format]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/tools/format/README.md
[exprc]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/examples/exprc/README.md
[exprc-tree]: https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/examples/exprc
[errors-sample]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/tests/errors/patterns.stderr
[skill]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/skills/rattle/SKILL.md
[related]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/RELATED_WORK.md
[antt-readme]: https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/antt/README.md
[site-install]: https://rattlelang.net/install
[rust-platforms]: https://doc.rust-lang.org/rustc/platform-support.html
[rust-install]: https://www.rust-lang.org/tools/install
[rust-std]: https://doc.rust-lang.org/std/index.html
[rust-errors]: https://doc.rust-lang.org/book/ch09-00-error-handling.html
[rust-modules]: https://doc.rust-lang.org/book/ch07-00-managing-growing-projects-with-packages-crates-and-modules.html
[rust-registries]: https://doc.rust-lang.org/cargo/reference/registries.html
[rust-test]: https://doc.rust-lang.org/cargo/commands/cargo-test.html
[rust-ffi]: https://doc.rust-lang.org/nomicon/ffi.html
[rust-ub]: https://doc.rust-lang.org/nomicon/meet-safe-and-unsafe.html
[rust-releases]: https://doc.rust-lang.org/book/appendix-07-nightly-rust.html
[rust-license]: https://www.rust-lang.org/policies/licenses
