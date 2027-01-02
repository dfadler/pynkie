# What the tools need in common

Written 2027-01-01 from the six briefs ([bundlers](bundlers.md), [watch](watch.md), [editor](editor.md), [REPL](repl.md), [playground](playground.md), [docs](docs.md)), [experiments](experiments.md), [prior art](prior-art.md), [agent evidence](agent-evidence.md), ADRs on `origin/main` (`e31be45`), and issues 2 and 40. No Pynkie compiler exists: the experiments used hand-written JavaScript and TypeScript, on one Mac. Designs here are proposals. The briefs include the experiments' results. Questions to decide are in the [grilling sheet](01-grilling-sheet.md).

## 1. The shared layer

Four things, in this order of certainty.

| Shared thing | What it is | Who needs it |
|---|---|---|
| **A. Compiler library** | synchronous, serialisable requests and responses; no IO, clock, process or required threads; host interfaces for the rest; builds for `wasm32` | all six |
| **B. Content-addressed cache** | immutable entries keyed by compiler build and inputs, atomic writes, deterministic output | bundlers, watch, editor, docs |
| **C. Versioned answers** | one envelope: format version, compiler build, edition, revision, overlay used, complete or superseded, stable ids, both syntax renderings | all six, and every agent |
| **D. Runner protocol** | load JavaScript, provide services, count steps, interrupt, record effects, return rendered values | test runner, watch, REPL, playground, editor live values, docs examples |

D is the one no single brief names. The REPL brief separates a Rust session from a JavaScript host (child process, tab or worker); the playground, `run --watch`, doctests and live values need the same seam. The host differs by runtime: terminating a worker stops runaway code on Node and Deno, at the cost of its heap, but Bun needs a child process ([experiment 15](experiments.md)). Evaluate by running emitted JavaScript behind this seam, not with a second Rust interpreter: a second evaluator has to match JavaScript numerics (bundlers P8).

## 2. Hypothesis: a shared long-running compiler service

**Already ruled out: the service as the shared layer.** These cannot depend on one:

- a browser page, which has no processes (playground);
- synchronous host hooks, such as Node's `registerHooks` (https://nodejs.org/api/module.html) and Jest's `process` for `require` (https://jestjs.io/docs/code-transformation);
- a sandboxed agent's shell: Claude Code's sandbox, when on, blocks Unix sockets by default on macOS, Linux and WSL2 (https://code.claude.com/docs/en/settings-reference). Its local MCP servers run outside it (https://code.claude.com/docs/en/sandboxing), so `pynkie mcp` may reach a daemon that a shell `check` cannot;
- CI and one-shot commands that must end (ADR 0007).

**Still open: the service as an optional host of library A.** For it: warm answers, unsaved-buffer overlays, and memory when many agents run at once. gopls is a precedent: optional, shared cache, a session per editor (https://raw.githubusercontent.com/golang/tools/master/gopls/doc/daemon.md).

Test, with the limit for each number written down before measuring:

| Measure on a generated 500-module project | Daemon not needed if |
|---|---|
| cold one-shot `check` from the disk cache after a one-line edit | inside the latency budget |
| total memory for 1, 4 and 8 clients in worktrees, separate processes | acceptable on a laptop |
| disk cache hit rate across worktrees | high enough that processes share work without sharing memory |
| the same inside an agent sandbox, Docker and WSL2 | not applicable: fallback must work there |

Already measured: 10,000 small files take 15 ms to stat and 173 ms to read and hash, warm cache. On a Docker Desktop bind mount a host delete produced no inotify event and a rename arrived as a create, so a watcher there must rescan or poll ([experiments](experiments.md)).

**The two briefs disagree.** Watch D2 wants a daemon per project, started only by `--watch`, `lsp` and `mcp`. Editor D1 wants one per user and compiler build, with thin clients. A design that holds both: in-memory state keyed by project root, compiler build and edition; disk cache shared per user; one process may hold several keys; one-shots reuse a daemon and never start one; every command falls back to in-process with the same answer. Whether one process or several hold the keys is the memory measurement.

## 3. Needs that conflict

| # | Conflict | Between | Design to prototype |
|---|---|---|---|
| 1 | The query engine must fork or revert cheaply, persist, and cancel, and also run in `wasm32`. Salsa clones share one storage and a write waits until the others are dropped (https://github.com/salsa-rs/salsa/blob/master/src/storage.rs); it cancels by unwinding (https://raw.githubusercontent.com/salsa-rs/salsa/master/src/cancelled.rs); `wasm32-unknown-unknown` defaults to `panic=abort`, and unwinding needs a nightly standard-library rebuild (https://github.com/rust-lang/rust/blob/main/src/doc/rustc/src/platform-support/wasm32-unknown-unknown.md) | watch C, editor P1, playground | spike before query code. A toy run ([19 to 24](experiments.md)): revert reruns the edit; no fork; cancel works natively, traps on stable `wasm32`, works with nightly unwinding. So: no cancel in the browser; else one database per candidate over cache B, or another engine. ADR 0009 counts on a query library and names none |
| 2 | A body edit can widen an importer's failure and service sets, because annotated sets are open (ADR 0006) | cutoff for watch, editor, HMR; API report in docs | make inferred sets part of each export's fingerprint, and decide whether an exported annotation bounds them |
| 3 | Three code-swap mechanisms: new URL plus cells (watch), facade in the adapter (bundlers), recompiled dependents as scripts (REPL). A run of the facade kept a held function current, left a copied value stale and did not re-render React | watch, bundlers, REPL | compiler answers one question, "what changed and may it swap", with one verdict vocabulary; hosts do the swap, with live getters and a React refresh signal; indirection stays in loaders so emitted output is unchanged (ADR 0005). Its call cost did not show in a single-shape loop |
| 4 | Stopping mid-step runs no `finally`; ADR 0006 says cleanup always runs and tasks stop between steps. A paused debugger trips the stall limit (ADR 0036, inference). A diverging tail loop may escape the step budget (inference) | REPL, watch, playground, editor | finalizers as runtime data; ADR wording "unless the process or evaluator is killed"; report `cleanup: incomplete`; count loop back-edges; debug suspends the stall limit. Keep the counter in a local or object field (0.57 ns per call against 4.0 ns for a module `let`) |
| 5 | ADR 0019 has two output layouts. Playground wants a self-contained script per entry; REPL wants script units | playground, REPL | one script-linking form for both, in the compiler, run over the corpus. Hosts constrain it: a module `blob:` worker fails in an opaque sandboxed frame in Chromium (classic `blob:` and `data:` module workers work), and a page CSP needs a nonce for entry scripts |
| 6 | Identity. Tree-order site numbers (ADR 0019) shift on edit | replay (watch, REPL, editor), HMR, docs links | three separate ids: symbol id (name, follows renames), content hash (cutoff), call-site id (definition plus ordinal) with a query that maps sites between two revisions and says "cannot match". Declaration maps carry TypeScript rename on 7.0.2 and 7.1.2 when it is not a local alias, not on 5.9.3 or 6.0.3; a 7.1 content mapper does with verbatim name spans ([27, 28](experiments.md)) |
| 7 | Purity is not a sandbox: foreign code and trust markers run any JavaScript, yet examples, live values, replay and search evaluate code unasked | all that evaluate | one rule: unasked evaluation only for code that reaches no foreign code; a compiler query answers that. Anything else needs a grant, and OS confinement where agents are involved. In browsers a sandboxed script can still leak by navigating its own frame |
| 8 | Agent worktrees want shared cache; `.pynkie/` is per project and its key is undecided (ADR 0019) | watch, editor, bundlers, docs | content-addressed user cache, per-project `.pynkie/` for manifests, run snapshots, generated types and session logs |

**Agreements worth recording once:** the core has no IO (editor, playground, docs printer, bundler wasm); the parser is lossless, recovers, and can say "input incomplete" (editor, REPL, playground); TypeScript sits behind a message protocol, not "a separate process" (ADR 0009 wording, editor and playground); one `.d.ts` emitter, including doc comments, feeds `build`, bundler types and published packages, with declaration maps covering each name.

**ADR amendments the briefs ask for, best batched:** 0006 (cleanup wording); 0009 (TypeScript isolate); 0015 (`doc`, `repl`, compile protocol or daemon, event schema); 0019 (cache key, third layout, linked runtime, ES2025 fallbacks, component boundary check); 0020 (clean filter fails); 0024 (`session`, `agentSession`, guides, denied warnings); 0036 (back-edge counting, `run` budgets, select by observed inputs, stall limit under debug); 0038 (secrets); 0039 and 0040 (refusals and effect runs inside examples).

**Missing decisions that block several tools:** a server service (watch socket hand-off; PR 104, still open, adds none); the browser platform (ADR 0028 leaves it open: playground preview, bundler client and server errors, components, REPL attach); React and components (open on issue 2); how an export with unmet services appears to JavaScript.

## 4. What the first compiler slice must do now

The slice already has `lsp`, `query`, `test`, both syntaxes, both build modes and the real runtime (issue 40), so each of these lands in code it writes anyway.

**Build in:**

1. Library A: host interfaces, no required threads, synchronous serialisable API, `wasm32` build of all library crates (query engine included) in CI from the first commit.
2. The query engine spike of conflict 1 before any query is written.
3. Inputs hashed by content; all results from one immutable revision; the envelope C on every structured output.
4. Record each fact a module reads, negative lookups included; hash per definition; fingerprint each exported interface with its inferred failure and service sets.
5. Symbol ids on diagnostics and hover; diagnostic identity that survives line shifts.
6. Error-tolerant lossless parser.
7. Cache: compiler build id in the path, temp file and rename, verify on read, deterministic output.
8. Runtime: user code resumed from a microtask (V8 termination in a timer callback crashed Node); finalizers as data; every service call through one interception point (fakes, traces, recording); step counting at calls and loop back-edges as a build flag.
9. Emitter: `/* @__PURE__ */` on every top-level call. Without it esbuild, Rollup, Rolldown and webpack each kept some unused code. esbuild `minify` and terser strip it, so published libraries must not be minified.

**Fix on paper only:** call-site identity and recording format with a redaction slot; adapter protocol and import specifier; documentation comment grammar; `.pynkie/` layout.

**CI gates from day one:** watch-style incremental output equals a clean build over edit sequences; number of re-run queries after a body edit; `wasm32` build.

## 5. Ideas that only appear when topics are combined

All proposals. A light [prior-art search](prior-art.md), mostly from search summaries, found relatives of each; open a source before quoting it. "Not found" is not a novelty claim.

| Idea | What it is | Already exists | What would differ |
|---|---|---|---|
| **Change report** (watch C, editor P1 and P2, REPL fork, docs api-diff, bundlers P5) | an agent submits a patch and gets back, without writing a file: diagnostics introduced and fixed, effect and service diff, affected tests, replay divergence, API change, new trust markers | previewing an edit (agent-lsp) | the contents: effects, services, API, replay |
| **Capability fence** (bundlers P5, editor P3, REPL policy) | `check --since=<rev> --deny-new=Network`. A guard over types, not a sandbox | Flix `eff-check` gates a locked function that gains an effect | per task; names the call site and trust markers |
| **One bundle** (playground share, REPL `promote`, watch recording, docs example, corpus case) | files, pins, claims and recording; runs with `pynkie run`, becomes a test unchanged | each artefact separately (Elm history export, Transcriptor) | one format |
| **Stale-memory query** (watch D9, docs, editor P7) | `query changed-since <context-id>` lists facts the compiler told an agent that are now false | none found using compiler dependencies | recompute the fact, not "a dependency changed" |
| **One habit table** (docs, diagnostics, completion, REPL, playground) | fed by ADR 0007's tracked guesses | rustdoc `doc(alias)` | one data file for every surface |
| **Hole session across hosts** (editor P6, REPL P7, playground) | expected type, allowed services, live values and passing examples as one answer | Hazel, Lean InfoView | services, and every host |
| **One measurement harness** | run each agent claim against a control | [21 designs](agent-evidence.md) | stand-ins let many run before the compiler |

Claim no agent benefit for any of these yet. Published work supports better feedback content; REPL and language-server results are mixed; nothing was found measuring effect signatures, check latency or change reports. Pynkie's annotated-view runs showed no benefit, but the second round hit a ceiling (ADR 0020, issue 70). Do not present typed-hole context (Hazel) or compiler-checked state migration (Lamdera) as new.

## 6. Order to grill in

Ordered by what is costly to retrofit and what other answers depend on. The sessions and questions are in the [grilling sheet](01-grilling-sheet.md).

## 7. Claims the recommendations rest on

"Brief" means a brief marked it verified and it was not re-checked here. "Run" means [experiments.md](experiments.md), for the versions listed there.

| claim | source | status |
|---|---|---|
| ADRs 0002, 0006, 0007, 0009, 0011, 0014, 0015, 0019, 0020, 0024, 0028, 0036, 0038, 0039 say what is cited | `git show origin/main:docs/adr/...` | verified here (keyword excerpts; 0024, 0036, 0038 read whole) |
| The first slice includes `lsp`, `query`, `test`, both build modes, the real runtime | issue 40 resolution comment | verified here |
| PR 104 is open and adds no server service | `gh pr view 104`, `gh pr diff 104` | verified here |
| Salsa clone and write behaviour, cancel by `resume_unwind`; `wasm32` defaults | links in conflict 1; experiments 21, 22, 24 | run, toy model |
| `registerHooks` synchronous (release candidate); Jest needs synchronous `process` for `require` | links in section 2 | verified here in docs |
| Claude Code's sandbox blocks Unix sockets by default; local MCP servers run outside it | links in section 2 | verified here in docs; not tried |
| gopls daemon is optional and shares its cache | link in section 2 | verified here in docs |
| Pure annotations; scopes dropped by re-bundlers; rename (9, 27, 28); `blob:` worker; frame leak; CSP nonce; facade; fuel cost; stat and hash; Docker events; Bun worker stop | experiments 1 to 4, 9, 10, 13 to 15, 18, measurements | run |
| Prior art in section 5 | [prior-art.md](prior-art.md) | mostly search summaries, unverified |
| A daemon beats the disk cache by enough to matter | nothing | unverified, section 2 test |
| Loader-level indirection can swap code under `run --watch` with unchanged output | inference (the facade run was under Vite) | unverified |
| One script-linking form serves REPL and playground | inference | unverified |
| The combined ideas help agents | nothing | unverified |
