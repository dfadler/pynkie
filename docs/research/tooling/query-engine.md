# Grilling brief: incremental query engine for the compiler

Session 1 of the tooling grilling. No issue. Written 2027-01-01 against ADRs on `origin/main`. No Pynkie compiler exists, and no candidate engine was benchmarked except Salsa on a toy model ([experiments](experiments.md) 19 to 24). Designs are proposals. "(inference)" is our reasoning; "(memory, unverified)" was not checked.

Answers already given: library rules from the first commit; playground compile in both browser and server as the feature needs; playground right after the first working compiler; the engine is to be researched and discussed again.

## 1. Short answer

1. One traced, content-addressed store of results per group of mutually recursive definitions: a static key, several `(trace, result)` pairs under it.
2. A trial edit is a private overlay on that store; discarding it is undo, and an old key that still matches is a revert hit.
3. A driver checks groups bottom-up in bounded steps, so cancel needs no unwinding and deep dependency chains do not use the native stack.
4. Build it either as our own engine or as Salsa plus a history table. Spike both before any query code; the lean is our own.
5. Before the first stored type, fix two things both need: position-free results, and how instance members declare failure and service sets.

## 2. What exists

Requirements: fork or cheap undo, cancel (also on stable `wasm32`), persist, `wasm32`, no required threads, Rust.

| Engine | Fork / undo | Cancel | Persist | wasm32 | Role for us |
|---|---|---|---|---|---|
| Salsa 0.29 | no; revert reruns (experiment 20) | native yes; stable wasm traps (21, 24) | optional feature, never run | toy builds and runs (23) | spike candidate |
| picante 3.0.0-rc.5 | database snapshots | drop the future (inference) | snapshot file and log | blocked as written | design reference |
| query-flow 0.18 | none: a clone shares nodes | `Result`, no unwinding | none seen | not built | design reference |
| QBICE 0.8 | none seen | drop the future (inference) | RocksDB or fjall | unproven | design reference |
| turbo-tasks | none seen | internal only seen | yes | `wasip1-threads`, nightly | reference |
| rustc queries | none | none (memory, unverified) | yes | not a library (memory, unverified) | copy ideas |
| Pyrefly | copy-on-write transactions | atomic flag, returns `Err` | none seen | has a wasm crate, not built | copy design |
| TypeScript 7 | snapshot clone | not checked | `.tsbuildinfo` | not Rust | copy design |
| Roslyn, rowan | immutable snapshots; syntax layer | tokens | no | rowan is Rust | rowan for the parser |
| Sorbet | copy of global state | epochs | cache | not a Rust library | copy ideas |
| Flow, Zig, Skip | Skip has versioned entries | varies | varies | not Rust libraries | copy ideas |
| Adapton, comemo | partial or not claimed | none documented | none documented | not checked | ideas |
| Differential, Datalog crates | retract a delta | not checked | not checked | not checked | set propagation at most |

No library examined is shown to meet all the requirements. That was not an exhaustive search.

### What to learn from each

- **Salsa.** Red-green revisions, backdating of equal results and durability levels ([algorithm](https://salsa-rs.github.io/salsa/reference/algorithm.html)); without durability rust-analyzer saw about 300 ms per edit validating std ([post](https://rust-analyzer.github.io/blog/2023/07/24/durable-incrementality.html)). A write sets a cancel flag and waits until it is the only handle ([storage.rs](https://github.com/salsa-rs/salsa/blob/master/src/storage.rs)); cancel is `resume_unwind` ([cancelled.rs](https://github.com/salsa-rs/salsa/blob/master/src/cancelled.rs)). `rayon` is a default feature ([Cargo.toml](https://github.com/salsa-rs/salsa/blob/master/Cargo.toml)). Open: speculative execution ([#931](https://github.com/salsa-rs/salsa/issues/931)), cancel bugs ([#1340](https://github.com/salsa-rs/salsa/issues/1340), [#1237](https://github.com/salsa-rs/salsa/issues/1237)), stale results in cycles ([#1350](https://github.com/salsa-rs/salsa/issues/1350)), push invalidation since 2018 ([#41](https://github.com/salsa-rs/salsa/issues/41)). The `fork_db` removed in [PR 1049](https://github.com/salsa-rs/salsa/pull/1049) was a shared-storage clone for a removed parallel feature, not a state fork; it says nothing about how upstream would take one.
- **picante.** The best fork story: snapshots hold their own inputs in persistent maps and deduplicate in-flight work ([README](https://github.com/bearcove/picante)). The repository is archived, facet removed the extracted crates ([commit](https://github.com/facet-rs/facet/commit/84c5a603)) and no new home was found. It uses `tokio::fs` and `Instant` ([persist.rs](https://github.com/bearcove/picante/blob/HEAD/crates/picante/src/persist.rs)). Forking it means owning an engine.
- **query-flow.** Cancel as an uncached `Result` value ([error.rs](https://github.com/ryo33/query-flow/blob/HEAD/crates/query-flow/src/error.rs)) and suspense back to the event loop ([README](https://github.com/ryo33/query-flow)). Cycles are errors.
- **QBICE.** Firewall and projection query kinds ([query.rs](https://github.com/Simmypeet/qbice/blob/HEAD/crates/qbice/src/query.rs)). Needs Tokio tasks and threads.
- **turbo-tasks.** The published crate is a placeholder ([crates.io](https://crates.io/crates/turbo-tasks)); using it means vendoring from Next.js.
- **rustc.** Stable IDs and result fingerprints, with a read-only previous graph and a new one ([guide](https://rustc-dev-guide.rust-lang.org/queries/incremental-compilation-in-detail.html)). Rust 1.52.1 [turned incremental off](https://blog.rust-lang.org/2021/05/10/Rust-1.52.1/) after verification found mismatches: ship recompute-and-compare from the first query.
- **Pyrefly.** An overlay holds only changed modules; commit is guarded; cancel is a flag checked between tasks; invalidation is per exported name ([state.rs](https://github.com/facebook/pyrefly/blob/main/pyrefly/lib/state/state.rs), [task_heap.rs](https://github.com/facebook/pyrefly/blob/main/crates/pyrefly_util/src/task_heap.rs)). Its state is built around Python modules.
- **TypeScript.** Lazy checking, and `Snapshot.Clone` sharing parse caches ([snapshot.go](https://github.com/microsoft/typescript-go/blob/main/internal/project/snapshot.go)).
- **Roslyn, rowan.** A fork is a new immutable solution ([docs](https://learn.microsoft.com/en-us/dotnet/csharp/roslyn-sdk/work-with-workspace)). Cached semantic objects can pin old versions ([#62674](https://github.com/dotnet/roslyn/issues/62674), cause unconfirmed). [rowan](https://github.com/rust-analyzer/rowan) gives lossless trees under any engine.
- **Sorbet.** Fast enough that coarse incrementality works; epochs for cancel ([post](https://blog.nelhage.com/post/why-sorbet-is-fast/), [LSP](https://sorbet.org/docs/lsp)). It judged a query rewrite too costly to retrofit ([post](https://blog.jez.io/making-sorbet-more-incremental/)).
- **Flow.** Signature firewalls from required export annotations gave about 6x on p90 rechecks ([post](https://medium.com/flow-type/types-first-a-scalable-new-architecture-for-flow-3d8c7ba1d4eb)). Pynkie applications stay unannotated, so our firewall is the inferred signature.
- **Zig.** Typed dependency kinds finer than "result changed" ([notes](https://gist.github.com/mlugg/73b3e60c803006f3556d87c9ed3e8a0e)); incremental mode was still experimental in [0.15.1](https://ziglang.org/download/0.15.1/release-notes.html).
- **Skip.** Versioned cache entries give snapshots and undo ([post](http://skiplang.com/blog/2017/01/04/how-memoization-works.html)).
- **Build Systems à la Carte.** Verifying and constructive traces are the names for the design here ([paper](https://simon.peytonjones.org/assets/pdfs/build-systems-jfp.pdf), not read in full).
- **matklad's critique.** Queries cannot beat the size of the change in the output, and checking dependencies has a cost ([post](https://matklad.github.io/2026/02/25/against-query-based-compilers.html)).

## 3. Beyond current standards

| Idea | What you get | Needs from the compiler | Risk, and the design that handles it |
|---|---|---|---|
| Candidate tournament | `check --candidate a --candidate b`: diagnostics, effects, API and affected tests side by side | overlays over one shared store | threads duplicating work: claim table keyed by static key; that key does not cover dependency answers, so a waiter checks the published trace against its own overlay and computes itself on a mismatch |
| Merge preflight | "your patch and that one break each other" before either merges | read and write sets per overlay by symbol id | false calm: intersect negative lookups too, then check the combined overlay |
| Assume a signature | "what breaks if `f` had this type?" with no body, then a work list | override a query result | hypothetical results leaking: tag them and never publish them to the shared store |
| Verified fixes only | the compiler proposes repairs, checks each, returns those that work | overlays, a fix generator, a step budget | search cost: budget per candidate, report what was not tried |
| Anytime check | `check --budget=N` returns findings, a "not checked" list and resumes | deterministic fuel, publish only finished groups | one very large group: report its size and measure it |
| Answer receipts | ask any process "is this still true?" | persisted trace per answer | compiler upgrade: compiler build in the key |
| Check while writing | an error before the file is finished | parser that says "incomplete", cheap checkpoints, order-independent results | noise from unfinished code: report only groups that are complete |
| Warm handoff | a sub-agent or CI job starts from the parent's cache | relocatable content-addressed records | corrupt or stale entry: verify hashes on read; never share a store between strangers |

[agent-lsp](https://github.com/blackwell-systems/agent-lsp) already previews edits through language servers, so "check without writing" alone is not new. The others were not found in a light search, which is not a novelty claim.

## 4. The agent angle

- The workload is many short-lived candidate edits against one base, from one-shot processes and parallel worktrees (inference). So current state should be a value, and the cache should outlive the process.
- [Trellis](https://arxiv.org/abs/2605.15238) checks code as a model writes it and rolls back with OS `fork()` of Clang or tsc; for tsc it reports rollback two orders of magnitude faster and end-to-end latency one order lower ([paper](https://arxiv.org/html/2605.15238)). tsc ran single-threaded in QuickJS for this, and Clang gained nothing end to end.
- ADR 0007 requires that a command can do what the language server does. Overlays, budgets and receipts therefore need a command form, not only a server.
- OS `fork()` is a fallback for Trellis-style rollback on Unix only, with no Windows answer.
- No evidence was found that any idea in section 3 helps agents beyond Trellis's latency result. Measure each against a control.

## 5. Fit with the ADRs

**Settled**

- [0009](../../adr/0009-first-compiler-in-rust-self-hosting-later.md): Rust, compiler as library crates, incremental queries and lossless trees from the first slice.
- [0011](https://github.com/dfadler/pynkie/blob/main/docs/adr/0011-modules-and-packages.md): module cycles within a package are checked as one unit; published exports are annotated, applications need not be.
- [0006](https://github.com/dfadler/pynkie/blob/main/docs/adr/0006-effect-carries-services-and-open-failure-cases.md): an annotated failure or service set is open ("at least these").
- [0007](https://github.com/dfadler/pynkie/blob/main/docs/adr/0007-coding-agents-are-first-class-users.md), [0015](https://github.com/dfadler/pynkie/blob/main/docs/adr/0015-one-pynkie-binary-and-its-commands.md): one binary, queries as commands, structured output, `.pynkie/` cache.
- [0036](https://github.com/dfadler/pynkie/blob/main/docs/adr/0036-tests-are-selected-by-path-and-limited-by-counted-steps.md): budgets are counted steps, not time.

**Blocked, unclear or to amend**

- 0009 counts on "a query library" existing in Rust and names none. Our own engine would change that premise, not the choice of Rust.
- 0011's "checked as one unit" must be read as meaning, not implementation, if the unit is the definition group. One sentence settles it.
- 0006 plus [0027](https://github.com/dfadler/pynkie/blob/main/docs/adr/0027-declaring-type-classes-instances-and-operators.md): open sets on class members let an instance add cases that only types reveal. Decision 4.
- [0019](https://github.com/dfadler/pynkie/blob/main/docs/adr/0019-runtime-forms-and-output-layout.md) leaves the cache key and invalidation undecided. Decision 8 fills it.
- No ADR covers a playground or a server compile.

## 6. Decisions to grill

Settle 4 and 5 first; both engine options depend on them.

### 1. Which engine

- A. Salsa alone. Fails fork. Its own cancel traps on stable `wasm32`, but under the step driver of decision 7 no write lands during a query, so that path would not run (inference, unverified).
- B. Salsa plus a traced history table. Fast start; two dependency records, and our own recorder because Salsa keeps no history.
- C. **Our own traced store at group granularity (lean).** One dependency record; fork, persist and cancel by construction. We must build durability, in-flight deduplication, cancel, eviction and diagnostics accumulation.
- D. Fork Salsa for `Result` cancel and copy-on-write memos. A deep change to type-erased, unsafe storage (inference) with upstream drift.
- E. Adopt or fork picante, or build on query-flow. Either is C with someone else's start.

Recommendation: spike B against C, then choose. Changes it: C's correctness or cycle work proving large, or editor queries such as hover needing much finer memo than a group (then B). Keep compiler logic as plain functions over one context that records every read, so the engine stays replaceable.

### 2. Unit of incrementality

- A. Module. Wrong unit: cycles make it large and applications have no annotations.
- B. **Definition group (recommended):** names each definition mentions, then strongly connected components across the package, then inference per component, then a canonical signature per definition as the firewall.
- C. Finer, per expression, as an extra layer later for editor latency ([incremental bidirectional typing](https://dl.acm.org/doi/10.1145/3763117)).

The key is split, because a key that depends on what the run reads cannot be built beforehand. Static key: compiler build, edition, settings, position-free hashes of the group's members. Under it: `(trace of facts and answer hashes, result)` pairs, where "absent" is an answer. A revert costs one check per trace entry. A full annotation (no open set) cuts the dependency edge before grouping. Changes it: real groups turning out huge.

### 3. How failure and service sets invalidate callers

- A. One fingerprint per export holding type and sets. One new failure in a leaf rechecks every caller body.
- B. **Two (recommended):** a type fingerprint that body inference reads, and a set summary (own cases, plus callee sets, minus handled, plus row variables) computed by a separate graph query. Small inspector queries report redundant `handle` arms, unneeded `provide`, closed annotations and `main`. ADR 0014's declared services allow bitsets.

Hard case: higher-order calls, where inference must record "this row variable receives those sets" without solving it. Changes it: failure payload types having to unify during set merging.

### 4. What may an instance member's sets be

- A. Exact: instances cannot add failures or services.
- B. **Varying sets are class parameters, fixed through a functional dependency (ADR 0003) and written in the instance head (recommended).** Callers read the head, never the body. Needs an amendment to 0006 for class members, and functional dependency syntax, which 0027 leaves open.
- C. Inferred from instance bodies: fixpoints across queries and groups discovered during inference.

Changes it: B making common instances painful to write. Then C, with fixpoint iteration in the engine ([Salsa's](https://salsa-rs.github.io/salsa/cycles.html) needs monotone values and panics past 200 iterations).

### 5. Positions in stored results

- A. Offsets and line numbers in results. A comment above a definition reruns it; views (ADR 0020) miss the cache.
- B. **Position-free (recommended):** hash a semantic tree per definition (no trivia or view spelling); results hold `(symbol id, node id)`; a separate source map gives ranges; doc comments hash separately; emitted code gets per-definition source maps joined at assembly.

CI gate: adding a line above a definition, or switching view, re-infers nothing. Nothing would change this; it is very costly to retrofit.

### 6. Trial edits

- A. A database per candidate: pays the cold check each time (15.1 ms and 4.2 MB on the toy).
- B. Apply, check, revert: pays the edit twice.
- C. **Overlay of changed inputs and new results over one shared store (recommended),** one commit at a time; abort drops it.

Changes it: the spike showing B's revert is cheap enough on real checking cost.

### 7. Cancel, including the browser

The earlier sheet said "no cancel in the browser". That is not forced. In single-threaded wasm no message arrives while synchronous code runs, so the code must return, suspend or be killed.

- A. Unwinding: needs a nightly standard library on `wasm32`.
- B. **Step driver (recommended):** `check_step(budget)` returns `Pending` or `Done`; JavaScript yields between steps. Finished results stay valid. Latency is bounded by the largest group.
- C. JSPI: suspend inside a query. Chrome 137, Firefox 153, Safari 27 ([Baseline](https://web-platform-dx.github.io/web-features-explorer/features/wasm-jspi/)); experimental in [wasm-bindgen](https://wasm-bindgen.github.io/wasm-bindgen/reference/jspi.html). It delivers the message but does not make unwinding work.
- D. Terminate the worker and promote a warm standby, seeded with completed records.
- E. A flag in `SharedArrayBuffer`: needs [cross-origin isolation](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer).

Natively, an atomic flag between steps. Changes it: one group taking too long, then add D, then C.

The driver also handles stack depth: build the name graph, run an iterative Tarjan, check in topological order, so queries never recurse down a long chain. Nested expressions still need explicit work stacks in parser, inference, hashing and printer. Rust's `wasm32` default stack is [1 MiB](https://doc.rust-lang.org/beta/nightly-rustc/src/rustc_target/spec/base/wasm.rs.html); ADR 0013's unbounded depth is about Pynkie programs, not the compiler.

### 8. Persistence

- A. Salsa serialisation: [serialises the database](https://github.com/salsa-rs/salsa/blob/master/src/database.rs) after cancelling other workers; not a shared multi-writer cache.
- B. SQLite WAL: one writer, [same host](https://sqlite.org/wal.html).
- C. [redb](https://github.com/cberner/redb): wasm behaviour unchecked.
- D. **Immutable pack files plus index, one new pack per writer, temp file and rename, verified on read, compaction by age and size (recommended).** Works over either engine; in the browser the same host interface is in memory.

Several traces per static key, newest first, with a cap. Changes it: pack count or load time at 100k definitions.

### 9. Threads

- A. Choose `Rc` or `Arc` later: a retrofit through every type.
- B. **`Arc`, and `Send + Sync` on every stored key and value from the first type, asserted by test (recommended).** Serial executor on wasm, pool natively; type variables stay inside one job; diagnostic order is deterministic.

Changes it: measured single-core `Arc` overhead being large.

### 10. Server compile beside browser compile

- A. A long-lived multi-tenant service with in-process cancel and eviction.
- B. **One disposable sandboxed process per request from a pre-warmed pool, same library (recommended).** Kill to cancel; no fork or eviction needed; strangers never write a shared cache, which prevents poisoning and timing probes. The Go playground runs programs in [fresh gVisor containers](https://github.com/golang/playground/blob/master/sandbox/sandbox.go) (its compile step was not checked).

The server adds no engine requirement. Changes it: pool refill cost.

### 11. Latency budgets (ours to change)

| Operation | Budget |
|---|---|
| diagnostics after a body edit | 100 ms ([response limits](https://www.nngroup.com/articles/response-times-3-important-limits/)) |
| signature or set change with wide fan-out | 1 s |
| each agent candidate after the first | 100 ms |
| cold one-shot with warm disk cache | 200 ms |

Sizes 1k, 10k and 100k definitions, cycles of 50 and 500, wide fan-in. The cold budget is tight: reading and hashing 10,000 small files alone took 173 ms and stat 15 ms, so hash only changed files.

### 12. Correctness gates

- A. Ordinary tests.
- B. **Recommended:** a recompute-and-compare mode; random edit, cancel and fork sequences must equal a clean check; publish a result only when complete; a serial `wasm32` build in CI; count of re-run queries asserted after an edit.

## 7. Only a prototype can answer

Extend the toy of experiments 19 to 24 with recursion and realistic inference cost, and build B and C of decision 1.

1. Longest single step on stable `wasm32`.
2. Revert and fork: time and memory for 1 and 8 candidates; mean trace length.
3. Type and set split, including the higher-order case: one new case in a leaf reruns no body that does not inspect it, within 1 s.
4. Pack store at 100k definitions: bytes, load, verify, 8 concurrent writers. Salsa persistence has never been run.
5. A 10k-deep chain (cold, and re-verify after a leaf edit) and 10k-deep nesting, on `wasm32` in browsers and on a non-main native thread.
6. Cold check on 1, 2, 4 and 8 cores; `Arc` cost on one.
7. Worker restart cost with a warm standby.

## 8. Claims the recommendations rest on

"Verified" means a source was read or a command run on 2027-01-01, some by earlier research passes whose scripts were not all kept.

| claim | source | status |
|---|---|---|
| Salsa cancels by unwinding; stable `wasm32` traps, nightly unwinding works | [cancelled.rs](https://github.com/salsa-rs/salsa/blob/master/src/cancelled.rs); experiments 21, 24 | verified, toy model |
| A Salsa write waits for other clones; revert reruns; no state fork | storage.rs; experiments 20, 22; [#931](https://github.com/salsa-rs/salsa/issues/931) open | verified |
| "Salsa removed database forking as unused, so a fork is hard to upstream" | [PR 1049](https://github.com/salsa-rs/salsa/pull/1049) diff | contradicted: it removed a parallel-feature clone |
| Salsa verifies memos recursively along recorded dependencies | [maybe_changed_after.rs](https://github.com/salsa-rs/salsa/blob/master/src/function/maybe_changed_after.rs) | verified |
| Deep chains would overflow the stack | inference | unverified |
| Salsa has no public API for a memo's read set, so B needs its own recorder | [lib.rs](https://github.com/salsa-rs/salsa/blob/master/src/lib.rs), [zalsa_local.rs](https://github.com/salsa-rs/salsa/blob/master/src/zalsa_local.rs): `QueryOriginRef::inputs` is crate-private | verified by reading exports, not compiled |
| Salsa fixpoint needs monotone values and panics past 200 iterations | [cycles.md](https://github.com/salsa-rs/salsa/blob/master/book/src/cycles.md) | verified |
| picante is archived, dropped from facet, and uses `tokio::fs` | GitHub API, facet commit, persist.rs | verified; not compiled for wasm |
| Tokio's `fs` feature, which picante enables, does not compile on `wasm32-unknown-unknown` (Emscripten differs) | [tokio docs](https://docs.rs/tokio/latest/tokio/), [picante Cargo.toml](https://github.com/bearcove/picante/blob/HEAD/Cargo.toml) | verified in docs, not compiled |
| Pyrefly overlays changed modules and cancels by flag | state.rs, task_heap.rs | verified by reading |
| JSPI suspending imports throw from a plain export; a real yield costs a few µs | a one-off run on Node 26.15.1 and Deno 2.9.7, script not kept | verified once, not reproducible from the repo |
| A step driver bounds cancel latency acceptably | nothing | unverified, prototype 1 |
| Name-built groups are correct under decision 4B | argument | unverified |
| A set summary can be separated from type inference | argument; toy sets only | unverified, prototype 3 |
| ADRs 0006, 0009, 0011, 0027 say what is cited | `git show origin/main:docs/adr/...` | verified (excerpts) |
| Our own engine is affordable to build and keep correct | nothing | unverified |
| JSPI is in Chrome 137, Firefox 153 and Safari 27 | [Baseline](https://web-platform-dx.github.io/web-features-explorer/features/wasm-jspi/) | verified |
| Trellis's tsc rollback and latency gains | [paper](https://arxiv.org/html/2605.15238) | verified as the authors' report |
| Flow's signature firewalls gave about 6x on p90 rechecks | [post](https://medium.com/flow-type/types-first-a-scalable-new-architecture-for-flow-3d8c7ba1d4eb) | verified by search excerpt; the page refused a direct fetch |
| Without durability, rust-analyzer spent about 300 ms revalidating std | [post](https://rust-analyzer.github.io/blog/2023/07/24/durable-incrementality.html) | verified |
| The claim table of section 3 is safe with traces | argument | unverified |

## Unresolved gaps

- The gap loop hit its round cap; the last answers (Pyrefly, JSPI and the step driver, the type and set split, the on-disk store, async engines) were not re-criticised.
- None of picante, query-flow, QBICE, turbo-tasks or Pyrefly was built for wasm or benchmarked.
- Hack, Polonius, Datafrog and Jane Street Incremental were not researched; the Salsa Zulip was not read.
- Licences were confirmed only for query-flow, QBICE and turbo-tasks among the candidates beyond Salsa.
