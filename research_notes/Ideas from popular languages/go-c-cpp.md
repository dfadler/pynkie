# Ideas from Go, C and C++

Surveyed on 2027-01-01 from primary sources. Go mostly offers tooling and evolution practice; C and C++ mostly offer lessons about unchecked assumptions, compile-time evaluation and diagnostics. Labels were checked against `docs/adr/` and the wayfinder map. Anything marked (unverified) is from memory.

## 1. Fixes that ship with the change (`go fix` and `//go:fix inline`)

**Takeaway:** a library author should be able to declare a migration in Pynkie source, and one command should apply it.

- Go 1.26 rebuilt `go fix` on the `go vet` analysis framework: "modernizers" rewrite code to newer features and APIs, only in files whose declared Go version allows them. One stated reason is that LLM assistants kept writing old idioms. Language proposals are now asked whether they need a modernizer. https://go.dev/blog/gofix
- A function marked `//go:fix inline`, whose body calls its replacement, has its calls rewritten to that body; editors show the same fix. https://go.dev/blog/inliner
- The hard cases are imperative: argument side effects reordering, `defer`, constants turning run-time errors into build errors, variables left unused. https://go.dev/blog/inliner

**For Pynkie: NEW** (the map records only that an edition removes something "only with a shipped codemod"). Purity removes most of Go's hard cases: substituting a pure expression keeps meaning, and an `Effect` argument is a value, so moving it runs nothing. What remains is crash order and repeated work, solved by binding the argument to a local name. So the codemod for an edition and a third-party rename can be one mechanism, written in ordinary Pynkie:

```ts
@deprecated(inline)
pub joinWith = (items: List<String>, sep: String) -> List.join(sep, items)
```

`pynkie fix` applies these, plus compiler-shipped modernizers, gated by edition. The publish-time API diff (ADR 0011) can refuse a removed export that never carried one. Fixes from dependencies are data the compiler interprets, not code it runs. This suits ADR 0007: an agent with stale knowledge writes the old form and the tool moves it forward.

## 2. A written compatibility promise, with behaviour switches keyed to the application

**Takeaway:** promise compatibility, list the exceptions, and give every behaviour change a named, temporary, countable switch.

- The Go 1 promise names its exceptions: security, unspecified behaviour, specification errors, bugs, unkeyed struct literals, added methods, dot imports, `unsafe`. It excludes performance and toolchain behaviour. https://go.dev/doc/go1compat
- A breaking behaviour change gets a `GODEBUG` name. Defaults follow the `go` line of the main module only; dependencies cannot set them. Settings last at least two years, and each has a runtime counter for non-default behaviour, so a team can see what still depends on it. https://go.dev/blog/compat , https://go.dev/doc/godebug
- The per-iteration loop variable change was gated on the module's `go` line, previewed behind a flag, and exposed tests that had passed by accident. https://go.dev/blog/loopvar-preview

**For Pynkie: NEW** (editions are open on the map). Editions cover source meaning. Library and runtime behaviour (sort order, `ToString` output, JSON details) cannot be fixed by a source codemod, so add:

```toml
edition = "2029"
behaviour = { floatToString = "2027" }   # temporary; each entry has a removal edition
```

Only the application sets it. The list of promise exceptions should cover Pynkie's own cases: a name added to the no-import list (ADR 0029) is edition-gated; adding a case to an exported sum type or a failure case to a function breaks callers and counts as a major change; `Debug` text is or is not stable (it decides whether snapshots, ADR 0040, survive upgrades).

## 3. Hash-based bisect over compiler decisions

**Takeaway:** every optional rewrite the compiler makes should be switchable per site, so a tool can find the one that changed behaviour.

- Go hashes each candidate location, enables a change only for hashes with a given bit suffix, and narrows the suffix until one site remains. It is used for optimiser rules, floating-point changes, library rewrites by call stack, and the loop-variable change. It needs deterministic tests and can rerun to detect flakiness. https://research.swtch.com/bisect

**For Pynkie: NEW.** ADR 0013 records that an unlawful instance changes results undetected under the loop rewrite; ADR 0021 has list-walk and builder rewrites; specialisation and faster per-target core replacements are further suspects. `pynkie test --bisect` answers "the rewrite in `Text.Lines.count`, line 14, changes this test". Pure code and recorded effects make Pynkie's tests far more deterministic than Go's, so the search is more reliable. The same switch bisects an edition migration or a dependency upgrade.

## 4. Fix safety as a rule, not a habit (Clang)

**Takeaway:** a machine-applicable fix must be very likely what was meant and must leave a program the compiler accepts; anything else is a suggestion on a note.

- Clang allows a fix-it on an error only when it very likely matches intent, recovers as if it were applied, never lets a fix on a warning change meaning, and moves other suggestions to notes, which are not auto-applied. https://clang.llvm.org/docs/InternalsManual.html
- Clang keeps the type names the programmer wrote, adds the expansion as "aka", and elides the shared parts of two large types when reporting a mismatch. https://clang.llvm.org/diagnostics.html

**For Pynkie: EXTENDS ADR 0007** (fixes as edits) **and the map's error-message rules.** Put an `applicability: "safe" | "suggestion"` field in the structured diagnostic; `pynkie fix` applies only `safe`. The corpus (ADR 0034) applies every `safe` fix to its case and rechecks. For structural records, show the alias the author wrote, then the differing fields only.

## 5. Flight recorder: the crash report is a replayable test

**Takeaway:** keep the last N performed effects in a ring buffer in production and write it out on a crash or on request.

- Go's flight recorder holds the last seconds of the execution trace in memory, bounded by age and bytes, and the program snapshots it when it detects a problem. https://go.dev/blog/flight-recorder

**For Pynkie: EXTENDS ADR 0007, 0014 and 0038.** Recording is decided for development builds, and recordings already serve tests. Making the buffer available in release builds, bounded and off by default, turns a production crash into `pynkie test` input: same service calls, same results, same pure code, so the failure reproduces. Go's trace cannot do that. Costs and solutions: ring buffer stores references to immutable values and serialises only on dump; fields need a redaction rule (ADR 0038 already leaves secrets open).

## 6. Test results cached because purity makes it sound

**Takeaway:** never rerun a plain test whose definitions did not change.

- `go test` reuses successful results when flags are cacheable and the files and environment variables the test read are unchanged; `-count=1` disables it. It also runs a high-confidence subset of `go vet` before the tests. https://pkg.go.dev/cmd/go

**For Pynkie: EXTENDS ADR 0036 and 0038.** Plain tests are hermetic by rule, so no file or environment tracking is needed: the key is the hash of every definition the test reaches, plus compiler version, runtime and budgets. Property tests draw a random seed per run (ADR 0035), so cache their pass only per seed and keep running them, and never cache `test.integration`. Show `(cached)`. This keeps the agent loop of ADR 0007 fast on large projects.

## 7. Coverage-guided fuzzing over the recorded choices

**Takeaway:** the same property test should be able to run as a fuzzer.

- Go's built-in fuzzer is coverage-guided, runs the seed corpus as ordinary tests, minimises a failure and writes it under `testdata/` where `go test` reruns it. https://go.dev/doc/security/fuzz/
- libFuzzer also instruments comparisons, so an input gets closer to a magic value bit by bit, takes dictionaries and merges corpora. https://llvm.org/docs/LibFuzzer.html , https://clang.llvm.org/docs/SanitizerCoverage.html

**For Pynkie: EXTENDS ADR 0025, 0033 and 0036.** The choice record is already the ideal thing to mutate, and the compiler already counts coverage. `pynkie test --fuzz=<name> --budget=...` mutates records, keeps those reaching new branches, and feeds comparison operands back (the compiler owns every comparison). The durable failure stays counterexample source (ADR 0025); the corpus is a disposable cache. Effects add a second input space: fuzz the results a fake service returns, including its failure cases.

## 8. Simulated time and scheduling (`testing/synctest`, race detector)

**Takeaway:** a test's clock should advance by itself when every task is blocked, and the scheduler's order should be seeded.

- Inside a synctest bubble the clock is fake and advances only when all goroutines are durably blocked; if nothing can unblock them the test fails as a deadlock. Real I/O and mutexes do not count. https://pkg.go.dev/testing/synctest , https://go.dev/blog/synctest
- The race detector finds only races that actually execute, at 5-10x memory and 2-20x time. https://go.dev/doc/articles/race_detector

**For Pynkie: EXTENDS ADR 0038** (`Clock.fake`) **and 0036.** The runtime owns every task, so it does this without Go's caveats: auto-advance, report "no task can proceed" with each task's trace, and no manual advancing. There are no data races, but there are order races between tasks sharing a `Ref` or a service. Draw the schedule from the choice record, so a property test explores interleavings and shrinks to the simplest failing one. This needs an atomic `Ref.update` as the obvious spelling, and a warning for `get` then `set` across a step.

## 9. Dependency upgrades that report new powers (govulncheck, and beyond)

**Takeaway:** analyse what a program can reach, not what it installed.

- govulncheck reports a vulnerability only when your code can call the vulnerable function, using a curated database. https://go.dev/blog/vuln

**For Pynkie: NEW** (the map has foreign-code controls and an audit command, not reachability). Without dynamic dispatch on names or mutation, reachability from `main` is much sharper than in Go; the foreign boundary is the one blind spot and is already listed. `pynkie audit` can go further: "upgrading `text` 2.1 to 2.2 adds service `Network` to `Lines.count`, and one trust marker". Put this in the publish-time API diff and in `pynkie add`.

## 10. Supply chain: lowest version, hashes in a public log, no code at install

**Takeaway:** resolution should be predictable, content verifiable, and installing or building should run nothing from a dependency.

- Go takes the highest of the minimum versions required (minimal version selection): a new release changes no build, and consumers get the versions authors tested. Its weakness is inaccurate minimums. https://research.swtch.com/vgo-mvs
- `go.sum` records hashes; a public append-only transparency log makes a version mean the same bytes for everyone, with no author keys. Moved tags are caught. https://go.dev/ref/mod
- There are no post-install hooks and builds run no dependency code; `retract` and `// Deprecated:` live in the module file. https://go.dev/blog/supply-chain , https://go.dev/ref/mod

**For Pynkie: EXTENDS ADR 0015** (own resolver, lockfile and integrity checks). When the client arrives: lowest satisfying version as the default, reading npm's lower bounds; never run lifecycle scripts of a Pynkie package; a lockfile `pynkie check` verifies. Solutions to the npm fit: other tools will still resolve highest, so `pynkie check` compares the installed tree with its own answer; keep minimums honest with a `--lowest` CI run, which is the default here anyway. A checksum log can cover Pynkie packages without replacing npm.

## 11. Pin the compiler in the project, fetch it on demand

**Takeaway:** the project file should say which compiler it needs, and any installed `pynkie` should obey.

- Since Go 1.21 the `go` line is an enforced minimum; an older toolchain downloads and runs the newer one, and a `toolchain` line constrains only local work, not dependents. https://go.dev/blog/toolchain
- `go mod init` in 1.26 writes the previous release as the language version, so new modules stay usable by more people. https://go.dev/doc/go1.26
- `go.mod` also records project tools, run with `go tool`. https://pkg.go.dev/cmd/go

**For Pynkie: EXTENDS ADR 0015 and 0024** (`edition` says nothing about which compiler). npm's devDependency already pins for projects; the gap is single files, a global binary and a newer dependency. Solution: a package's published metadata states its minimum compiler, the error names it, and `pynkie` runs the pinned one. Compiler-printed guides (ADR 0007) then always match. Tools (generators, linters) declared in the project run as `pynkie tool <name>`.

## 12. Compile-time evaluation without a second language

**Takeaway:** any pure expression should be evaluable at compile time, with a crash reported as a compile error.

- C++ constant evaluation rejects undefined behaviour and exceeded limits, so an overflow in a `constexpr` is a compile error rather than a run-time surprise. https://en.cppreference.com/w/cpp/language/constant_expression
- The `constexpr` subset was widened release by release, with `consteval` and `constinit` added to say when evaluation happens (unverified). C23 added `#embed` for binary files. https://en.cppreference.com/w/c/23

**For Pynkie: NEW.** Purity gives the whole language from day one, so avoid C++'s years of carve-outs: no annotation on the function, one marker on the use, a step budget (the counting ADR 0036 already uses), checked semantics identical to run time (ADR 0012), and target-independent floats as the map already wants.

```ts
pub dateRule = const(Regex.parse("\\d{4}-\\d{2}-\\d{2}"))   // bad pattern fails the build
schema = const(Embed.text("schema.sql"))
```

The spelling is a placeholder. Literals in user-defined types (URLs, patterns, decimals) follow from this.

## 13. Bounded consequences for unchecked claims (C and C++ undefined behaviour)

**Takeaway:** write down the worst an optimisation may do when a claim the compiler trusted is false.

- C keeps undefined behaviour for speed; the optimiser assumes it never happens, so a program's behaviour can change in ways far from the mistake. https://blog.llvm.org/2011/05/what-every-c-programmer-should-know.html
- C++26 adds "erroneous behaviour": an uninitialised read is wrong and diagnosable, yet has a defined result, with an explicit opt-out for experts. https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2024/p2795r5.html
- libc++ offers hardening tiers (none, fast for production, extensive, debug) and, for adoption, an observe mode that logs and continues. https://libcxx.llvm.org/Hardening.html
- UBSan's full runtime is for testing; production uses trap or minimal runtime modes. https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html

**For Pynkie: EXTENDS ADR 0013, 0022 and 0037.** Pynkie's trusted claims are trust markers and type-class laws. State a guarantee: a false claim may change which values you get or how often a foreign function runs, never type safety, a service you did not list, or an unchecked crash outside ADR 0012's list. Development builds check what can be checked (call a `trust pure` function twice, sample `loop` laws). **EXTENDS ADR 0023/0024:** `boundaryChecks` is a boolean; a third value that logs and continues helps adoption, and can be added as a new value without a rename.

## 14. Profiles: look first, then feed the compiler

**Takeaway:** one command to profile in Pynkie terms, and a committed profile the build uses.

- Go's PGO reads a `default.pgo` committed beside the main package, reports 2-14% gains, tolerates source drift and is designed not to oscillate between builds. https://go.dev/doc/pgo

**For Pynkie: NEW.** `pynkie run --profile` reports by Pynkie definition, merging deep twins, specialised copies and library frames (source maps alone will not do that). `pynkie build` then uses `default.profile` to choose what to specialise, inline and, later, emit as WebAssembly (map: output targets). This is the answer to the type-class cost of issue 16 where whole-program specialisation would grow output too much.

## 15. Compile speed as a property of the language

**Takeaway:** design so that checking a module reads only small interfaces of its direct imports.

- Go forbids import cycles and unused imports, and the compiler reads export data from direct dependencies only; the authors report a roughly 40x fanout of source read in a large C++ program as the problem avoided, about fifty times worse than Go. https://go.dev/talks/2012/splash.article

**For Pynkie: EXTENDS ADR 0009 and 0011** and the map's compile-time budget. Pynkie allows cycles within a package and infers exports in applications, which both widen recompilation. Solutions: cache an inferred interface per module and stop invalidation when its hash is unchanged; treat a cycle as one unit and report its size and cost (`pynkie query timings`); let the formatter write export annotations, which makes interfaces cheap. Applications compile dependencies from source (ADR 0019), so cache dependency artifacts by content hash, shared across projects.

## 16. Smaller confirmations

- **CONFIRMS ADR 0004/0020:** gofmt has no options, and a canonical form lets rewrite tools make clean diffs. https://go.dev/blog/gofmt
- **CONFIRMS ADR 0006:** Go passes `context.Context` as a first parameter everywhere and advises against storing it; Pynkie's inferred services and scoped tasks do this without the parameter. https://go.dev/blog/context-and-structs . One **EXTENDS ADR 0006/0014:** Go added a cancellation *cause*; an interrupted Pynkie task should record who stopped it and why (timeout, sibling failed, parent ended) in its trace. https://pkg.go.dev/context
- **CONFIRMS ADR 0006:** leaked goroutines are common enough that Go 1.26 added an experimental leak profile; scoped child tasks prevent the class. https://go.dev/doc/go1.26
- **EXTENDS ADR 0019:** Go's toolchain builds bit for bit from source on any host and publishes an independent verifier. Make same-input, same-bytes output a stated guarantee so a registry can check that a package's `dist/` came from its source. https://go.dev/blog/rebuild
- **NEW (if telemetry is ever wanted):** Go's design collects counters only, from a public configuration, and was changed to opt-in. https://research.swtch.com/telemetry-design
- **CONFIRMS** the map's editions: C++ "epochs" proposed per-module opt-in with a shared intermediate form, against unremovable bad defaults; it was not adopted (adoption status unverified). https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2019/p1881r0.html

## Traps to avoid

- **Undefined behaviour as an optimisation licence.** See section 13.
- **Promising neither stability nor breakage.** WG21 in 2020 declined to promise ABI stability and also did not agree a break (search summary of the minutes, not read directly). https://isocpp.org/files/papers/N4870.pdf . State what is stable: source per edition, yes; compiled output and `.pynkie/` layout, no. A position paper argues for migration tooling over compatibility or a frozen ABI: https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2020/p2137r0.html
- **Only adding, never removing.** The epochs paper notes that each simplifying replacement still adds to the total. Section 1 is the removal tool.
- **Defaults that cannot be changed.** Uninitialised variables and implicit conversions, same paper.
- **Two null-like states.** A Go interface holding a nil pointer is not `nil`. https://go.dev/doc/faq . Check that foreign `null`/`undefined` can never become a present `Some` of nothing.
- **Unused code as a hard error during development.** Go rejects unused imports and variables and has no warnings, so people write dummy references. https://go.dev/doc/faq . Pynkie's split is better: warn in development, refuse in release (as with holes), and let `fmt` or `fix` remove unused imports. Keep Go's good half: every warning must be actionable.
- **Verbose failure plumbing that can no longer change.** Go abandoned new error syntax after years without consensus. https://go.dev/blog/error-syntax . ADR 0006 and 0022 avoid it; decide such forms before 1.0.
- **Package management left to third parties** (C and C++ with several incompatible managers and build systems) (unverified as a primary-source claim). ADR 0015 already avoids it.
- **Textual inclusion.** Headers and macros cost compile time and tooling accuracy (unverified beyond the Go talk's fanout figures). Keep any future code generation or deriving working on the typed tree.

## Not covered

- C++ concepts, contracts, modules, coroutines and profiles; C strict-aliasing and memory-safety work beyond section 13; these matter more once the native target is designed.
- Go generics history, the memory model, cgo, `embed`, `internal/` directories, `gopls`, the playground and `go doc` (ADR 0040 covers tested examples).
- AddressSanitizer and ThreadSanitizer internals: relevant to the native target's runtime and to testing foreign code there.
- The Go module reference was read in part (the last 15,000 characters were not), and the Clang internals manual only in its first half.
