# Grilling brief: watch mode for build, run and check (issue 123)

Issue: https://github.com/dfadler/pynkie/issues/123. Written 2027-01-01 from sources. Experiments run afterwards (2027-01-01, one Mac: macOS 27.2, arm64; hand-written stand-in code, no compiler) are in [experiments.md](experiments.md). This brief includes their results; each holds for that input and those versions only.

Status words: "unverified" means not checked against a primary source; "proposal" is a design idea, not a tool fact. Section 8 says what was rechecked; a second pass tried to refute those rows, and a third checked the remaining tool facts, the same day.

The issue still calls ADR 0036 an open pull request. It is on `main`.

## 1. Short answer

1. `--watch` on `build`, `check` and `run`, opt-in like `test --watch` (ADR 0036), all over one incremental engine.
2. Never silently stale: events are hints, content hashes are truth, every result names the revision it answers for.
3. `run --watch` restarts by default, runs cleanup, owns the listening socket, and keeps the old program while the new source has errors. Typed hot swap comes later.
4. A warm daemon accelerates one-shot commands, but no command depends on it.
5. Beyond others: diagnostic deltas, checking an edit without writing it, and replaying recorded effects against new code.

## 2. What exists

| Tool | Change detection | Rerun | Running program | Source |
|---|---|---|---|---|
| tsc 6 and below, tsgo (TS 7) | FS events by default since 4.9; tsgo has its own watcher with 50 to 500 ms debounce | incremental; single-file fast path in tsgo | none | [TS 4.9](https://devblogs.microsoft.com/typescript/announcing-typescript-4-9/), [debounce.go](https://github.com/microsoft/typescript-go/blob/main/internal/fswatch/debounce.go), [watcher.go](https://github.com/microsoft/typescript-go/blob/main/internal/execute/watcher.go) |
| esbuild | polling, random subset per scan | full rebuild with caching | reload only | [watch](https://esbuild.github.io/api/#watch) |
| Vite | file events | per file, no type check | HMR with `accept`, `dispose`, `data`, `invalidate` | [HMR API](https://vite.dev/guide/api-hmr) |
| Zig | watches needed directories, 50 ms debounce | dirty steps; incremental opt-in | none | [0.14 notes](https://ziglang.org/download/0.14.0/release-notes.html) |
| Dune | native events | watch process is an RPC server | none | [RPC](https://dune.readthedocs.io/en/stable/rpc.html) |
| Bazel + ibazel | `--watchfs` (off by default); rerun is a separate tool | [change pruning](https://bazel.build/reference/skyframe), [persistent workers](https://bazel.build/remote/persistent) | restart, or keep alive and send events on stdin | [ibazel](https://github.com/bazelbuild/bazel-watcher), [flags](https://bazel.build/reference/command-line-reference) |
| Watchman | daemon with clock ids | not a builder | not applicable | [clockspec](https://meta.github.io/watchman/docs/clockspec) |
| Flow, Hack | autostarted server | incremental check | none | [Flow CLI](https://flow.org/en/docs/cli/), [Hack client](https://github.com/facebook/hhvm/blob/master/hphp/hack/src/client/client_connect.ml) |
| Node `--watch`, Deno | imported modules | none | restart; Deno `--watch-hmr` patches and restarts on failure (its source says V8 15.8 removed live edit, so there it always restarts) | [Node](https://nodejs.org/api/cli.html#--watch), [Deno](https://docs.deno.com/runtime/run/watch_mode/), [hmr.rs](https://github.com/denoland/deno/blob/main/cli/tools/run/hmr.rs) |
| Bun | imported modules | re-transpiles all on `--hot` | `--watch` runs the kill-signal handlers and restarts, with an optional `--check` type check first; `--hot` keeps `globalThis` | [Bun](https://bun.com/docs/runtime/watch-mode) |
| Gradle `--continuous` | FS events with a quiet period; [no network file systems](https://docs.gradle.org/current/userguide/file_system_watching.html) | reruns the requested tasks; daemon keeps state | none | [continuous builds](https://docs.gradle.org/current/userguide/continuous_builds.html), [daemon](https://docs.gradle.org/current/userguide/gradle_daemon.html) |
| Elm | no watch command; `reactor` compiles when a file is opened or the page refreshed | per request | browser refresh | [commands](https://github.com/elm/compiler/blob/master/terminal/src/Main.hs) |
| Cargo 1.99, Go 1.27 | no watch command in `cargo --list` or `go help` | external tools | external | [cargo-watch](https://github.com/watchexec/cargo-watch) (on life support; its README names Bacon), [gow](https://github.com/mitranim/gow) |

### What to learn from each

- **tsc / tsgo:** the worst failures are silent. Projects at shallow paths stopped rebuilding ([#64425](https://github.com/microsoft/TypeScript/issues/64425)), Docker watch saw nothing ([#63646](https://github.com/microsoft/TypeScript/issues/63646)), watch setup on large solutions took tens of seconds ([#4614](https://github.com/microsoft/typescript-go/issues/4614)), FSEvents failed on large `node_modules` ([#4378](https://github.com/microsoft/typescript-go/issues/4378)). All four are closed as completed. A competing compiler's [benchmark](https://github.com/oxc-project/tsrs/pull/390) (M3 Max, two tsgo sessions, vscode) reports 9.13 s for tsgo 7.0.2's first build and 1.9 to 2.5 s per comment or type-error edit; it was not reproduced. Start watching before the first scan and test these shapes.
- **esbuild:** polling is portable but a first change can take up to 2 s. CLI watch ends when stdin closes, so it does not outlive an agent's process ([docs](https://esbuild.github.io/api/#watch)). Copy the second idea.
- **Vite:** its docs say HMR updates can arrive in under 50 ms, for transpiling without type checking ([features](https://vite.dev/guide/features)). An update nothing handles, or one inside a circular dependency, causes a full reload ([troubleshooting](https://vite.dev/guide/troubleshooting)).
- **Zig:** 63 ms recheck against 14 s cold on a half-million-line codebase, errors only with no binary emitted ([0.14 notes](https://ziglang.org/download/0.14.0/release-notes.html)); 228 to 288 ms incremental rebuilds of the compiler itself, binary included, after a 36 s first build ([devlog](https://ziglang.org/devlog/2026/)).
- **Dune:** one server that other commands forward to ([PR](https://github.com/ocaml/dune/pull/11712)). Also what goes wrong: rebuilds stopped after an FSEvents overflow ([#16052](https://github.com/ocaml/dune/issues/16052)), and a forwarded build hung forever ([#16625](https://github.com/ocaml/dune/issues/16625)). Forwarding needs a deadline and a fallback, and must not drop flags ([PR](https://github.com/ocaml/dune/pull/11833)).
- **Watchman:** clock ids give "what changed since"; cookie files order a query after earlier writes, but its docs say FSEvents gives no such guarantee ([cookies](https://meta.github.io/watchman/docs/cookies)). Hold notifications during VCS operations ([subscribe](https://meta.github.io/watchman/docs/cmd/subscribe)).
- **Bazel:** a structured change event to a live program is a good protocol. Directory renames left stale state under `--watchfs` ([#26866](https://github.com/bazelbuild/bazel/issues/26866)).
- **Flow / Hack:** autostart is convenient. Flow may answer with outdated data by default ([cli.rs](https://github.com/facebook/flow/blob/main/crates/flow_command_utils/src/cli.rs)), and old, closed reports show a server that does not respond or takes all the memory ([1428](https://github.com/meta/flow/issues/1428), [4046](https://github.com/meta/flow/issues/4046)). Hack's client asks a server of another version to exit when it may start a new one ([client_connect.ml](https://github.com/facebook/hhvm/blob/master/hphp/hack/src/client/client_connect.ml)).
- **Running programs:** signalling only the app leaves its subprocesses holding the port ([oxc-node #875](https://github.com/oxc-project/oxc-node/issues/875)); Node documents the same for Linux grandchildren ([child_process](https://nodejs.org/api/child_process.html)). Kill the tree: a new process group on Unix ([kill](https://man7.org/linux/man-pages/man2/kill.2.html)), which a child that calls [setsid](https://man7.org/linux/man-pages/man2/setsid.2.html) escapes, and a job object with kill-on-close on Windows ([job objects](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects)).
- **Terminal:** clearing the screen annoys people with several watchers ([TS #21824](https://github.com/microsoft/TypeScript/issues/21824); Bun offers [`--no-clear-screen`](https://bun.com/docs/runtime/watch-mode)). Do not clear when output is not a TTY.
- **Stalled designs:** Gleam `--watch` on `build` has been open with no agreed shape ([#2570](https://github.com/gleam-lang/gleam/issues/2570)). cargo-watch's author cites too many incremental changes with too little overarching design ([README](https://github.com/watchexec/cargo-watch)). Decide the shape once.
- **Gradle:** a daemon is reused only if Java and JVM arguments match, and stops after three idle hours or on low memory. Continuous build can miss the creation of a missing input directory and ignores build-script changes. Watch absent paths and configuration too.
- **Lean 4:** elaboration is a tree of snapshot tasks with cancellation tokens, reused after a syntax comparison and reported before the whole file finishes ([Basic.lean](https://github.com/leanprover/lean4/blob/master/src/Lean/Language/Basic.lean), [Lean.lean](https://github.com/leanprover/lean4/blob/master/src/Lean/Language/Lean.lean)). A model for streaming partial results.
- **Adapton, Skip:** [Adapton](https://docs.rs/adapton/latest/adapton/) is demand-driven change propagation with named nodes; [Skip](https://github.com/skiplabs/skip) now presents itself as a framework for reactive services. Neither changes a recommendation here.

### The operating system layer

- inotify is not recursive and can overflow ([man7](https://man7.org/linux/man-pages/man7/inotify.7.html)). FSEvents can require a recursive rescan ([Apple](https://developer.apple.com/library/archive/documentation/Darwin/Conceptual/FSEvents_ProgGuide/UsingtheFSEventsFramework/UsingtheFSEventsFramework.html)). Windows discards the whole buffer on overflow ([Microsoft](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-readdirectorychangesw)).
- Rust's `notify` wraps these and documents silent network mounts, WSL2 Windows paths, saves that replace the file (watch the parent directory) and a polling watcher with a 30 s default interval ([docs](https://docs.rs/notify/latest/notify/)).

Docker Desktop bind mount, raw inotify ([experiment 18](experiments.md)): host create and modify arrived, a host rename arrived as a create and a delete, and no close-write arrived; the container's own disk reported them all.

So: watch directories, rescan on overflow, compare hashes, and on a bind mount rescan or poll even without overflow, since events miss deletions. Say so when polling.

## 3. Beyond current standards

"Not found" below means a limited search found no tool doing it, not that none does.

| Idea | Needs from the compiler | Risk, and a design that handles it |
|---|---|---|
| **A. Answers tied to a snapshot.** Each result carries `snapshot` and `complete`; `check --expect=File@hash` answers only for that content or newer. | content-hashed inputs; all diagnostics from one immutable revision | 10,000 files of 3.5 KB, warm cache: stat 15 ms, read and SHA-256 173 ms ([measurements](experiments.md)); cold, CI and network disks unmeasured. Stat normally, hash for `--expect` and CI. |
| **B. Diagnostic deltas.** `check --since=<snapshot>` reports introduced, fixed, unchanged. | diagnostic identity that survives line shifts; retained prior revisions | Memory. Keep a few revisions; if gone, return the full set and say so. Add a field or mode so ADR 0036's whole-run events stay. |
| **C. Check an edit without writing it.** MCP takes a patch and returns diagnostics and affected tests; several candidates can be compared. | cheap forkable input layers over shared results | Salsa does not fork: clones share one storage, a write waits for all of them to drop ([storage.rs](https://github.com/salsa-rs/salsa/blob/master/src/storage.rs)), and the old forking feature was removed ([#1049](https://github.com/salsa-rs/salsa/pull/1049)). Design to prototype: queue candidates, apply each as a revision, query, revert; if that is too slow, one database per candidate over a shared content-addressed cache. This shapes the engine. |
| **D. Multi-file transactions.** `begin`/`commit` so a half-written refactor is not checked. | apply a set of changes as one revision | An agent never commits. Time out and mark results as mid-transaction. |
| **E. Why did this recompute?** Phase timings, what was invalidated, where cutoff stopped. | an invalidation trace | Trace cost. Off by default. CI can then assert "a body edit rechecks one definition". |
| **F. Swap verdicts.** Each `run --watch` cycle says `swapped`, `restarted` or `rejected`, with reasons. | per-definition hashes, type fingerprints, which values outlive a swap | A value of a changed type. Restart, or a typed `migrate : Old -> New` the compiler asks for as a hole. A same-type change of meaning still slips through, so keep a forced restart. |
| **G. Replay as the watch loop.** Replay one recorded run against each edit and report the first differing effect. | ADR 0007 recording; stable call-site identity across edits (ADR 0019 numbers sites by tree order, which shifts) | See below. |

Research on incremental bidirectional typing updates type errors in response to fine-grained edits ([paper](https://dl.acm.org/doi/10.1145/3763117)), and Hazel's fill-and-resume avoids restarting evaluation after an edit that only fills holes ([paper](https://arxiv.org/abs/1805.00155)). Only the abstracts were read.

**Replay risks (G).**

- Reordered or concurrent effects: match by task and call-site identity (definition path plus ordinal), and report "cannot match" instead of guessing.
- Replay touching real systems: a missing call is a divergence and never falls through; do not load real foreign modules; run under denied permissions. [Deno denies by default](https://docs.deno.com/runtime/fundamentals/security/); Node's `--permission` says it is no defence against malicious code ([permissions](https://nodejs.org/api/permissions.html)). Bun was not checked, so automatic replay is off there until opted in.
- Secrets: a `Secret<A>` type the recorder writes as a placeholder, plus per-field redaction for personal data (precedents: [Redacted](https://effect.website/docs/data-types/redacted/), [VCR](https://github.com/vcr/vcr)). Watch recordings stay in memory.

**Hot swap (F) in detail.**

- V8 live edit cannot be relied on: the protocol definition says the command always fails ([V8](https://github.com/v8/v8/blob/main/include/js_protocol.pdl)).
- Load the changed module under a new URL and route cross-module references through cells. A new query string loads the module again ([ESM](https://nodejs.org/api/esm.html)); old instances are kept, so restart at a threshold and say so. Node's `main` branch documents an experimental [`module.clearCache`](https://github.com/nodejs/node/blob/main/doc/api/module.md) (merged December 2026, no release number yet) and says a cleared ES module's memory may still not be fully reclaimed.
- Re-imports on Node 26.15.1, 2,000 reloads, were never freed: 7.9 KB each by query string, 8.2 KB by `data:` URL, 2.2 KB as `vm.Script` ([measurements](experiments.md)). A call through a cell cost 0.33 ns, no more than a bare call in a monomorphic loop; polymorphic sites were not tried.
- Running closures keep old code, as a suspended stack must. Erlang keeps "old" and "current" versions ([code loading](https://www.erlang.org/doc/system/code_loading.html)).
- Dart keeps field values without migrating them, allowing states neither version would produce ([Dart](https://github.com/dart-lang/sdk/blob/main/runtime/docs/hot-reload.md)). The type fingerprint rule avoids carrying a value across a type change.

**Browser programs.** The compiler derives the HMR boundary from purity and task scopes; bundlers brief [bundlers.md](bundlers.md) holds the adapter design. Glue lives in adapter files so `dist/` stays host-neutral. In a Vite run a facade kept a held function current, left a copied value stale and did not re-render React ([experiment 4](experiments.md)).

## 4. The agent angle

- An agent's command must end (ADR 0007). Add a bounded wait, `check --watch --until=clean --timeout=...` or MCP `wait_for_change(since)`.
- A one-shot `check` forwarded to a warm daemon gives watch speed without scraping a stream.
- Freshness is observable: the agent that just wrote a file sends or names its hash and never reads a stale green.
- Deltas (B), speculative checks (C) and replay (G) give the agent what its edit caused, before or without running the program.
- Agents see the paths and types of a replay divergence; values need an explicit flag.
- **Deliver in the command's answer.** In one vendor's [test](https://evilmartians.com/chronicles/type-errors-cost-our-coding-agents-under-one-percent-of-their-time) of pushed language-server diagnostics, the agent saw 66 of 234 reports: about half were superseded first and 51 arrived after its last step. Favour a bounded pull over a stream.
- **Sandboxes:** Claude Code's sandbox on macOS blocks every Unix socket by default, and listening and localhost connections are behind `allowLocalBinding`; on Linux and WSL2 only `allowAllUnixSockets` applies ([settings](https://code.claude.com/docs/en/settings-reference)). So a daemon may be unreachable, and the persisted cache must make cold one-shots fast on its own.
- Type feedback can help: a Meta Pyrefly experiment, as reported in a [talk recap](https://bernat.tech/posts/pycon-us-2026-typing-summit-recap/), moved success from 79.6% to 83.9% on well-typed code and found nothing measurable on lightly typed code. The vendor test above found no gain in solve rate.
- No controlled measurement of how check latency affects agent success was found (two searches). Pynkie would have to measure it.

## 5. Fit with the ADRs

### Already settled

- ADR 0036, for tests: flag and never default; rerun by import graph; failures first; each rerun a whole run with first and last events; the language server offers the same runs. `build`, `check` and `run` should copy it.
- ADR 0007: agents are first class; views over the same queries; effects can be recorded and replayed in development builds.
- ADR 0009: incremental queries from the first slice. ADR 0015: verbs, `--format=json`, exit codes, `.pynkie/`.
- ADR 0006: cleanup always runs and a task stops only between steps. ADR 0014: services are declared and the platform defines `main`.
- ADR 0005: any behaviour difference between development and release is a compiler bug. This binds inlining and hot swap in watch.

### Blocks, conflicts or needs amending

- **No decision for `build`, `run` or `check` watch.** That is this issue.
- **No daemon or compile protocol** among ADR 0015's commands.
- **ADR 0036 reruns by import graph only.** Snapshots and documentation examples (ADR 0040), recordings (ADR 0038) and foreign files can change results without a `.pnk` import changing. Proposal: select by observed inputs.
- **ADR 0006 "cleanup always runs" cannot hold** for a killed process, a synchronous foreign call that never returns, or a long pure loop that never yields. State it as "unless the process is killed", report `cleanup: incomplete`, and give foreign declarations an `AbortSignal` (proposal).
- **ADR 0019 leaves the `.pynkie/` key and invalidation open.** Watch and parallel agents need them: content-addressed entries, atomic writes.
- **ADR 0019 site numbers** follow tree order, so they are not a stable identity across edits (blocks G as is).
- **ADR 0011 module cycles** make a cycle one checking unit, so cutoff must work per exported fact inside it.
- **Server programs:** ADR 0014 and the proposed command-line platform ([PR 104](https://github.com/dfadler/pynkie/pull/104)) have no server service, so a supervisor cannot yet hand a program its socket.
- **Secrets in recordings** are undecided (ADR 0038), and watch replay makes it urgent.

## 6. Decisions to grill

### D1. Which commands take `--watch`

Options: (a) `test` only plus external watchers; (b) `build`, `check`, `run`, `test`; (c) a separate `pynkie watch <verb>`.
Recommendation: (b), one spelling, opt-in.
Changes it: a wish for one watcher running several verbs at once would favour (c).

### D2. Engine and daemon

Options: (a) each `--watch` is its own process, no daemon; (b) a daemon only `--watch`, `lsp` and `mcp` start, which one-shots reuse; (c) one-shots autostart it too.
Recommendation: (b). Any command falls back to in-process with the same answer. Key the socket by project root, compiler build and edition, so versions coexist and nothing is killed on mismatch. Idle exit and a memory cap. Under our own network-denying Seatbelt profile (not Claude Code's sandbox), Unix and loopback TCP listen gave `EPERM` and `fs.watch` worked ([smaller checks](experiments.md)).
Changes it: cold one-shot from the persisted cache being too slow, which favours (c). Hack and Flow autostart ([Flow CLI](https://flow.org/en/docs/cli/)); Bazel idles its server out ([client/server](https://bazel.build/run/client-server)).
Gradle likewise reuses a daemon only when version and JVM arguments match and stops it when idle or short of memory ([daemon](https://docs.gradle.org/current/userguide/gradle_daemon.html)).
Also grill: per project, or one per user sharing dependency results across worktrees (less memory, one crash hits all).

### D3. Freshness contract

Options: (a) trust events; (b) events plus a stat of known inputs per request, hashing what changed; (c) hash every input per request.
Recommendation: (b), with (c) for `--expect` and CI (warm cache, 10,000 files: 15 ms against 173 ms); revision id on every run. Rehash a file whose mtime is not older than when it was recorded, Git's racy rule ([racy-git](https://git-scm.com/docs/racy-git)).
Changes it: stat cost at realistic size or on network or CI disks.

### D4. What is watched

Options: (a) a directory glob; (b) exactly what the compiler and runner read, including probed-and-absent paths.
Recommendation: (b), with a periodic rescan or polling on bind mounts, where deletes were missed ([experiment 18](experiments.md)): sources and directory listings, `pynkie.toml`, `package.json` with the four compiler-owned fields removed (so `build` cannot trigger itself), lockfile plus actual peer resolution, foreign `.js` and `.d.ts`, snapshots, recordings, Markdown with examples, linked workspace packages by real path. `run` also takes `--env-file` and `--watch-path`, which adds inputs. Node's `--watch-path` instead turns module watching off ([CLI](https://nodejs.org/api/cli.html#--watch-path)).
Changes it: tracking observed reads proving unreliable for foreign code, which it cannot see.

### D5. `build --watch` and `dist/`

Options: (a) write as each module finishes; (b) compute the whole revision, write only if error-free, changed bytes only, manifest last.
Recommendation: (b): temp file and rename, dependencies first, delete only files in the previous manifest, `dist/_pynkie/manifest.json` as the commit point. One OS lock per output directory. `run` and `test` execute from an immutable `.pynkie/run/<revision>/`.
Real conflict: a rename is atomic for one name only ([POSIX](https://pubs.opengroup.org/onlinepubs/9799919799/functions/rename.html)), so per-file renames are not a transaction across files. Manifest-aware readers are consistent; other watchers are only eventually consistent.
Changes it: users wanting partial output while errors exist, as `tsc` does by default ([noEmitOnError](https://www.typescriptlang.org/tsconfig/noEmitOnError.html) is false).

### D6. `run --watch`: restart or swap

Options: (a) restart; (b) hot swap by default; (c) restart by default, `--hot` opt-in later.
Recommendation: (c). On errors keep the old program and mark it stale. Restart only when emitted `.js` changed. Replay piped stdin up to a cap. A program that exits is rerun on the next edit. Keeping the old program on errors is a judgement for the maintainer, not a researched preference; Bun's `--watch --check` instead waits for the next change without running the file ([Bun](https://bun.com/docs/runtime/watch-mode)).
Changes it: measured restart time in a real app being dominated by loading dependencies. Try a warm standby process and the [compile cache](https://nodejs.org/api/module.html#module-compile-cache) first.

### D7. How the old program stops, and who owns the port

Options: (a) kill; (b) signal and wait; (c) control channel that interrupts `main`, deadline, then kill the process tree.
Recommendation: (c), with no overlap of old and new; the tree is a process group or job object (section 2). Node's signals on Windows terminate abruptly ([process](https://nodejs.org/api/process.html)), so the channel is a local socket or named pipe, not a signal and not Node IPC: its docs only cover Node children of a Node parent ([child_process](https://nodejs.org/api/child_process.html)), and those docs give no wire format for a non-Node parent. It does work: a Rust parent with a `socketpair` on fd 3 plus `NODE_CHANNEL_FD` round-tripped JSON with Node, Bun and Deno on macOS ([experiment 17](experiments.md)). The recommendation still avoids resting on an undocumented format; Windows was not tried. The sandbox rule above can block that socket, so fall back to stdin.
Sockets: on Node on Linux and macOS, Rust binds and the child inherits the descriptor; on Windows, where Node cannot listen on a descriptor ([net](https://nodejs.org/api/net.html)), and on Deno and Bun, Rust proxies bytes. A Node parent passing an accepted socket (not a Rust parent's listening one) was served by Node and Deno children, while Bun threw `TODO case net.Socket` ([experiment 16](experiments.md)): proxy on Bun, and on Deno until listening-descriptor inheritance is tried. Connections queue during restart. This works only through a Pynkie server service; foreign code calling `listen` gets a plain restart. `reusePort` is not portable ([net](https://nodejs.org/api/net.html), [Bun cluster](https://bun.com/docs/guides/http/cluster)).
Changes it: a decision not to ship a server service, or proxy cost (client address is lost without a preamble).

### D8. Output under `--format=json`

Options: (a) a continuous diagnostic stream; (b) ADR 0036's whole runs.
Recommendation: (b): `run-start {revision}`, events, `run-end {outcome: ok | problems | superseded}`, then `idle`, with changed paths, action (`recheck`, `reload`, `restart`) and reason. Report detect, check, process-ready and app-ready times separately. An edit mid-run cancels `check`, with a starvation bound; publishing `dist/` is never cancelled.
Changes it: consumers wanting deltas only (idea B as an added mode).

### D9. What invalidates a dependent

Options: (a) importer graph by file; (b) a hash of each module's exported interface; (c) record each fact actually read, with its hash.
Recommendation: (c), as GHC records used declarations ([guide](https://downloads.haskell.org/ghc/latest/docs/users_guide/separate_compilation.html)). Facts include types, instance heads and their holding module, effect rows, inlined bodies, build settings and negative lookups. Use [Salsa](https://salsa-rs.github.io/salsa/reference/algorithm.html) in memory and Pynkie's own records on disk. Test that watch output is byte-equal to a clean build of the same mode over edit sequences.
Counter-argument: fine-grained queries cost memory and are hard to profile; coarse stages may be enough ([matklad](https://matklad.github.io/2026/02/25/against-query-based-compilers.html)). rustc pays for persisted fingerprints too ([guide](https://rustc-dev-guide.rust-lang.org/queries/incremental-compilation-in-detail.html)).
Changes it: measurements showing per-module interfaces recheck little enough.

### D10. Latency budget

Options: (a) none; (b) one compile number; (c) per-phase budgets benchmarked in CI.
Recommendation: (c). `node -e 0` took a median 27 ms over 20 runs on one Mac (Node 26.15.1), a cost a Node launcher pays before Pynkie does anything. A later 3-run `time -p` gave 0.02 s. No target number has a source; set budgets from the prototype. Put the native binary directly on the path where the install allows: esbuild's install script replaces its JavaScript shim with the executable, and the shim stays if scripts are skipped ([getting started](https://esbuild.github.io/getting-started/)).
Changes it: agent-success measurements showing latency under some threshold does not matter.

### D11. First slice

Options: (a) nothing; (b) fix the input key, manifest and write order, revision field and query boundaries now, then `check --watch`; (c) everything including daemon and supervisor.
Recommendation: (b), and then in order: `build` and `run --watch`, daemon, supervisor, swap, replay. All stay in the plan; the order follows what is expensive to retrofit.
Changes it: the first slice's program being a server, which pulls the supervisor forward.

## 7. Only a prototype can answer

- Whether apply, query and revert, or one database per candidate, is fast enough for C. *Run on a toy model ([19, 20, 22](experiments.md)), which says nothing about real checking cost:* revert reruns what the edit did; a second database costs a cold check.
- Stat and hash cost at 10,000 files, warm and cold cache, CI disk, network mount. *Run warm only:* 15 ms stat, 173 ms read and hash ([measurements](experiments.md)).
- Whether a Node child can adopt a listening socket a Rust parent bound, on Linux and macOS. *Open.* Related runs: [16 and 17](experiments.md) used a Node parent for the socket and an IPC channel from Rust.
- Edit-to-result time for tsgo, Dune, Bazel and Pynkie on one machine and comparable projects.
- How check latency changes agent success and cost.
- Memory per project, persisted cache size and load time at 500 modules, Salsa persistence maturity (not run: needs a serializer crate).
- Salsa cancellation under a stream of edits. *Run in part ([21](experiments.md)):* single cancels took 0.2 ms median natively; a stream was not run.
- Socket hand-off and queueing under load; Bun and Deno descriptor adoption. *Run in part ([16](experiments.md)):* Node and Deno served a passed socket, Bun threw. Load and queueing open.
- Cost of cells in development output and the leak rate of re-imported modules. *Run on stand-ins:* no measurable call cost when monomorphic; 2.2 to 8.2 KB retained per reload ([measurements](experiments.md)).
- Restart time of a real app with dependencies; whether a warm standby helps.
- Whether stable call-site identity survives ordinary edits (G).
- Daemon behaviour inside a sandbox, on WSL2 and in Docker. *Run in part:* `EPERM` under our own Seatbelt profile; Docker bind-mount events miss deletes ([experiments](experiments.md)). Claude Code's sandbox and WSL2 not tried.

## 8. Claims the recommendations rest on

"Verified" means the source was fetched or read again while writing this brief, or the run named in [experiments.md](experiments.md), for its versions only. "Unverified" includes claims a research pass reported from a page that was not rechecked.

| Claim | Source | Status |
|---|---|---|
| ADR 0036 decides `test --watch` as described and is on `main` | `git show origin/main` | verified |
| ADR 0019 leaves the `.pynkie/` key open and numbers raise sites by tree order | ADR 0019 | verified |
| ADR 0038 leaves secrets in recordings undecided | ADR 0038 | verified |
| PR 104 (open) adds no server service | `gh pr diff 104`, no match for server, socket or listen | verified |
| tsc uses FS events by default since 4.9 | https://devblogs.microsoft.com/typescript/announcing-typescript-4-9/ | verified |
| tsgo debounce is 50 ms minimum, 500 ms maximum | debounce.go | verified |
| esbuild polls a random subset, up to about 2 s; CLI watch stops when stdin closes | https://esbuild.github.io/api/#watch | verified |
| TS #64425, #63646, #4614, #4378; Dune #16052, #16625; Bazel #26866 are closed as completed; Gleam #2570 is open | GitHub API | verified (state and title only) |
| Zig 63 ms recheck on 500k lines; 228 to 288 ms rebuilds | Zig 0.14 notes, 2026 devlog | verified |
| Vite says HMR can be under 50 ms | https://vite.dev/guide/features | verified |
| FSEvents gives no ordering guarantee for cookie sync | Watchman cookies page | verified |
| inotify is not recursive and overflows; FSEvents can demand a rescan; Windows discards the buffer | man7, Apple, Microsoft pages | verified |
| `notify` documents silent network and WSL2 cases, parent-directory watching, 30 s polling | https://docs.rs/notify/latest/notify/ | verified |
| Node cannot listen on a descriptor on Windows; kill signals there are abrupt | Node net, child_process, process docs | verified |
| Node documents no IPC wire format for a non-Node parent | child_process docs; run, experiment 17 | verified (by absence); a Rust parent worked on macOS |
| `reusePort` is ignored on Windows and macOS under Bun | Bun cluster guide | verified |
| Claude Code's macOS sandbox blocks Unix sockets by default | settings-reference | verified (not tried in a sandbox) |
| Salsa has backdating, cancellation and an initial persistence feature | algorithm page, CHANGELOG; run, experiments 19 and 21 | verified; persistence not run |
| Salsa cannot fork inputs; clones share storage | storage.rs, PR #1049; run, experiment 22 | verified (a write waited for a held clone) |
| The V8 live-edit command always fails | js_protocol.pdl | verified |
| Bun `--hot` re-transpiles everything; Deno `--watch-hmr` restarts on failure | Bun docs, Deno docs and hmr.rs | verified |
| `node -e 0` is about 27 ms | 20 runs, one Mac, Node 26.15.1; 3 later runs gave 0.02 s | verified |
| A Docker Desktop bind mount reports every host change by inotify | run, experiment 18 | contradicted (delete missed, rename seen as create) |
| A passed socket is served by Node, Bun and Deno children | run, experiment 16 | contradicted for Bun; Node and Deno served it |
| Stat 15 ms, read and hash 173 ms for 10,000 files | run, measurements | verified, warm cache only |
| Deno denies permissions by default; Node's model does not stop malicious code | Deno and Node docs | verified |
| Rehash when mtime is the same as or newer than the record | racy-git | verified |
| GHC records the fingerprints of what a module used | GHC user guide | verified |
| Rename is atomic per name; nothing makes several renames one step | POSIX rename | verified |
| A new query loads a module again; `clearCache` (unreleased) may not reclaim ES module memory | Node esm docs, `doc/api/module.md` on `main` | verified |
| Cargo and Go have no watch command | `cargo --list`, `go help` | verified |
| `tsc` emits despite errors by default | noEmitOnError page | verified |
| Process groups and job objects cover a tree, except a child that leaves its group | kill, setsid, job objects pages | verified (not run) |
| tsgo takes 1.9 to 2.5 s per edit on vscode | competitor benchmark, tsrs PR 390 | unverified (not reproduced) |
| Half of pushed diagnostics were superseded before the agent read them | Evil Martians post | verified as their claim; one vendor |
| No ADR says whether foreign `.js` is copied into `dist/` | `git grep` over `origin/main` docs | verified (search) |

## Unresolved gaps

- The gap loop hit its round cap; the last answers were not re-criticised.
- No neutral latency comparison across tools, and no acceptable-latency threshold, was found.
- No rebuild measurements for Dune watch or ibazel were found, and none from Microsoft for tsgo watch.
- Gradle, Elm, Lean 4, Adapton and Skip got a short look at docs or source, not user reports.
- No ADR says whether foreign `.js` is copied into `dist/`.
- Whether users want the old program kept while the new source has errors is unresearched.
