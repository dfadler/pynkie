# Grilling brief: REPL (issue 125)

Issue: https://github.com/dfadler/pynkie/issues/125. Written 2027-01-01. No Pynkie compiler exists, so every design here is a proposal. Experiments run afterwards (2027-01-01, one Mac: macOS 27.2, arm64; hand-written stand-in code, no compiler) are in [experiments.md](experiments.md). This brief includes their results; each holds for that input and those versions only.

Status words: "(memory, unverified)" is recall; "proposal" is a design idea, not a tool fact. Section 8 says which claims were checked. Tool facts in sections 2 to 4 were read at the linked source on 2027-01-01 unless marked; many complaints are old, so dates and issue states are given where known.

## 1. Short answer

1. A REPL that is a **session**: one process holds types, source and live values; terminal, editor, MCP and commands are clients. One-off `eval` still exits with no session (ADR 0007).
2. Every entry is **checked before it runs** and shows its type, services and failure cases; a per-service policy (`real`, `fake`, `ask`, `deny`) gates it.
3. **Edits keep state**: dependents are recompiled, stale values are marked, and recorded effects are never performed again without being asked.
4. Beyond most: fork and what-if over effects, restarts from a failure over recorded effects (Common Lisp already has restarts), and `promote` from session to tests.
5. Hard parts to prototype first: interrupting without losing the heap, replay identity, and saying honestly when grants are only a guard.

## 2. What exists

| Tool | What matters for Pynkie | Source |
|---|---|---|
| GHCi | Runs `IO` expressions at the prompt; `:load` and `:reload` discard prompt bindings | https://downloads.haskell.org/ghc/latest/docs/users_guide/ghci.html |
| utop | Runs `Lwt` and `Async` values automatically, can be switched off | https://github.com/ocaml-community/utop |
| IEx | `pry`, `break!`, `--remsh` into a running node; `.iex.exs` per project; shell history is off unless enabled | https://iex.hexdocs.pm/IEx.html |
| nREPL | `op`, `id`, `session` messages; middleware; interrupt op; output quotas | https://docs.nrepl.org/nrepl/design/overview.html, https://docs.nrepl.org/nrepl/ops.html |
| SLIME and Common Lisp | Debugger with restarts; live class redefinition | https://slime.common-lisp.dev/doc/html/, https://www.lispworks.com/documentation/HyperSpec/Body/04_cf.htm |
| Jupyter | Separate control channel for interrupt; `is_complete`, `complete`, `inspect` | https://jupyter-client.readthedocs.io/en/stable/messaging.html |
| Unison | `>` watch lines in a file, cached by expression hash, no IO | https://www.unison-lang.org/docs/tour/_scratch-files/ |
| Livebook | Cells run in a predictable order; stale cells marked | https://github.com/livebook-dev/livebook |
| marimo | Reactive reruns; lazy mode marks stale instead | https://docs.marimo.io/guides/reactivity/ |
| F# Interactive | `#r "nuget:..."` adds packages in-session | https://learn.microsoft.com/en-us/dotnet/fsharp/tools/fsharp-interactive/ |
| Ammonite (deprecated) | Its notice says Ctrl-C handling, pretty printing and dynamic libraries moved into the Scala REPL from 3.8.2; Ctrl-C there uses bytecode instrumentation to stop code that never checks | https://ammonite.io/, https://github.com/scala/scala3/pull/24194 |
| Swift | REPL is LLDB with an embedded compiler | https://www.swift.org/documentation/lldb/ |
| Smalltalk, Pharo | Create a missing method in the debugger and continue; saving a change restarts that method | https://exercism.org/docs/tracks/pharo-smalltalk/tests |
| Node | A `const` bound with top-level `await` can be reassigned afterwards (documented limitation) | https://nodejs.org/api/repl.html |
| Deno | `--eval-file` preload (relative imports resolve against the working directory), `_` and `_error`, saved history with Ctrl-R, `DENO_REPL_HISTORY` to move or disable it | https://docs.deno.com/runtime/reference/cli/repl/ |
| elm repl | Node fed generated JavaScript, a process per evaluation, no live heap | https://github.com/elm/compiler/blob/master/terminal/src/Repl.hs |
| PSCi | Node (the browser backend was removed in 0.15.0); shows values through an `Eval` class | https://github.com/purescript/documentation/blob/master/guides/PSCi.md, https://github.com/purescript/purescript/blob/master/app/Command/REPL.hs |
| shadow-cljs | Server compiles; a browser or Node runtime evaluates | https://shadow-cljs.github.io/docs/UsersGuide.html |
| Calva, Julia, Quokka | Inline evaluation in the editor; Quokka reruns as you type | https://calva.io/eval-tips/, https://code.visualstudio.com/docs/languages/julia, https://quokkajs.com/docs/ |
| Rails, Tidewave | Rails console `--sandbox` rolls back database changes; Tidewave gives agents MCP `project_eval` inside a running app | https://guides.rubyonrails.org/command_line.html, https://github.com/tidewave-ai/tidewave_phoenix |

### What to learn

- **Loved:** the error leaves the stack standing, so you fix and continue (Lisp users) https://news.ycombinator.com/item?id=36903775, https://news.ycombinator.com/item?id=37846457. Smalltalk users describe listing every instance of a class, inspecting and editing it in the running program, and writing code in the debugger https://news.ycombinator.com/item?id=6484300, https://isaiahperumalla.wordpress.com/2008/06/10/smalltalk-a-world-of-living-objects/. All are individual comments, not a survey.
- **Table stakes:** Python 3.13 made multiline editing with preserved history a headline change https://docs.python.org/3/whatsnew/3.13.html.
- **Reload loses or keeps the wrong state** (the largest complaint found): GHCi drops bindings; Clojure's own guide shows running loops that keep an old function value https://clojure.org/guides/repl/enhancing_your_repl_workflow; IPython autoreload cannot reload C extensions and duplicates enums https://ipython.readthedocs.io/en/stable/config/extensions/autoreload.html; Julia could not redefine structs before 1.12 https://github.com/JuliaLang/julia/pull/57253.
- **Hidden order:** 36% of notebooks with determinable order had out-of-order cells (Pimentel et al.) https://leomurta.github.io/papers/pimentel2019a.pdf.
- **Prompt differs from file:** Node has no static `import` at the prompt https://github.com/nodejs/node/issues/48084 (closed as not planned).
- **REPL as a second implementation rots:** users reported Swift crashing on completion and broken history (2020) https://forums.swift.org/t/swift-repl-history/34378.
- **Silence:** a Unison report of seconds after save with no sign of work https://github.com/unisonweb/unison/issues/4532 (closed as not planned, 2026).
- **Interrupt depends on the platform:** nREPL's fallback used `Thread.stop`, which Java 20 removed https://github.com/nrepl/nrepl/issues/296 (since closed); Calva still warns that interrupt may not work https://calva.io/eval-tips/.
- **Typed history:** GHCi `:show bindings` lists types but omits shadowed names https://downloads.haskell.org/ghc/latest/docs/users_guide/ghci.html. One search found no REPL that searches history by type (not proof none does); P8 over the session log would.
- **Take from protocols:** nREPL's ids, sessions, ops, interrupt and quotas; Jupyter's control channel and incomplete-input query. nREPL's maintainer reports that editors which tried Clojure's built-in `prepl` mostly lacked ids and interrupt and returned to nREPL; its criticised parts are bencode and middleware https://batsov.com/articles/2026/05/20/nrepl-forever/, https://metaredux.com/posts/2023/03/26/bad-nrepl.html (an interested source).

## 3. Beyond current standards

All proposals, and several have prior art: restarts (Common Lisp, P6), edit and continue (Smalltalk, P7), and running programs with holes (Hazel, https://hazel.org/, P7). Not finding the rest above does not show that no tool has them.

| # | Idea | Needs from the compiler | Risk | Design that handles it |
|---|---|---|---|---|
| P1 | Plan before perform: type, services and failures shown before anything runs | inferred sets per entry (ADR 0006); a session-level provide | `trust pure` code can lie (ADR 0002) | list the trust markers reached; OS confinement for real safety. Later steps cannot be listed in advance, since sequencing is closures (ADR 0005), so show a trace afterwards |
| P2 | Reload without losing state | content hashes per definition and a definition dependency graph (neither decided; ADR 0009 gives incremental queries), a session emit mode | a third emit mode may differ from release | recompile dependents so calls compile as in release; add the mode to differential tests; mark old values stale |
| P3 | Replay that never performs | stable identity per effect call: entry, step, branch, iteration, never arrival order | edits shift identity; a crash between perform and record | reuse only when path, operation and argument hash match; otherwise stop and ask; show "outcome unknown" |
| P4 | Typed migration: a held `Note@1` asks for `Note@1 -> Note` as a hole | session-only version tags, runtime type descriptions | wide changes flood the session | derive unchanged fields; recompute from history instead; leave stale |
| P5 | Fork, diff, what-if ("what if the read failed with `NotFound`?") | the log, fakes, structural diff | live handles do not copy | a fork lists them as "not started" |
| P6 | Restart from a failure: retry with fixed code or supply the failing value | traces (ADR 0014), the log | a handle closed by unwinding | rerun pure code against recorded results, no held continuation; refuse the restart if a handle is needed |
| P7 | Holes that show live values: "at this hole, `line = "a,b,"`" | a dev hole that suspends (today it crashes, ADR 0012) | resuming repeats effects | resume by replay; release still refuses holes |
| P8 | Goal queries: "what turns `Bytes` into `List<String>`?", "find a counterexample" | the hole-fit query (ADR 0007), derived generators | search noise | rank by services needed, pure first |
| P9 | `promote`: entries become a definition and a test with its recording | dependency slicing, formatter, ADR 0038 and 0040 formats | examples with an `Effect` are not run (ADR 0040) | effectful entries become `test.integration` with `Test.replay`; pure ones become `// =>` when the value compiles back and compares equal, else refuse and say why |
| P10 | Attach to a running dev program | dev module registry and an evaluation endpoint | remote code execution | Unix socket or tokened localhost with `Origin` and `Host` checks; no effects until granted; never in release |

### Runtime design the ideas rest on

**Where state lives.** An earlier draft was "load the log, apply one step, exit". It does not hold: cost grows with the session, and closures and handles cannot be serialised. Proposal: a live session process is authoritative; the log is the recovery record. Replay happens only after the evaluator dies, and lists what it cannot rebuild.

**Hosts.** The Rust session owns source, types and log. A host only loads JavaScript, performs effects and returns rendered values: a Node, Bun or Deno child process, a browser tab, or a playground worker. A child process keeps crashes, out-of-memory and confinement outside the session owner.

**Evaluation unit.** Prompt entries run as block-wrapped scripts or functions, not ES modules, because the module cache is keyed by URL with no documented eviction (https://nodejs.org/api/esm.html). In a rerun on Node 26.15.1, 2,000 entries retained 1.8 MB as scripts and 8.0 MB as modules; a later run measured 2.2 KB per reload by `vm.Script` against 7.9 by query string and 8.2 by `data:` URL ([measurements](experiments.md)). Project modules stay ES modules at content-hashed URLs, and imports in an entry lower to `await import()`.

**Interrupt,** in order: (1) a cooperative flag or fuel check at counted calls and loop back-edges; (2) V8 termination from an in-process worker (`inspector.Session.connectToMainThread` https://nodejs.org/api/inspector.html, then `Runtime.terminateExecution`, marked experimental https://chromedevtools.github.io/devtools-protocol/tot/Runtime/, no port) for foreign loops; (3) kill and replay.
- (2) keeps the heap only if the loop was running in a microtask. In a rerun, a loop in a microtask was stopped and the process lived; the same loop in a timer callback crashed Node. So the runtime would always resume user code from a microtask.
- Termination runs no `finally`, so scope finalizers must be runtime data run afterwards, and the stopped fiber is marked dead. ADR 0006 says a task stops only between steps: this is a real conflict, and (2) needs it written as an exception.
- (3) per runtime ([experiment 15](experiments.md); Node 26.15.1, Deno 2.9.7, Bun 1.3.9): `worker.terminate()` stopped sync, microtask, timer and `Atomics.wait` loops on Node and Deno, but only the timer case on Bun. So the evaluator is a worker on Node and Deno and a child process on Bun. Terminating a worker discards its heap: this is the kill-and-replay step, not a way to keep state.
- `vm` `breakOnSigint` with an external SIGINT is not a substitute: Node stops sync loops, and microtask loops only with `afterEvaluate`; Bun stops sync only; Deno exits the process.
- Fuel cost for (1), Node, 3e8 calls: bare call 0.33 ns, counter in a local or object field 0.57 ns, module-level `let` 4.0 ns (5.5 under Bun and Deno), `Atomics.load` 6.6 ns. Keep the counter in a local or object field.
- Deno and Bun are untested for (2). The design assumes page code cannot terminate its own main thread (memory, unverified), so a tab relies on (1) and reload.
- (1) has a precedent: the Scala REPL stops non-cooperative code by instrumenting it https://github.com/scala/scala3/pull/24194.
- **Browser CSP:** without `'unsafe-eval'`, `eval` and other string-to-code methods are blocked, and inline scripts need `'unsafe-inline'`, a nonce or a hash https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src. Vite's default evaluator uses `AsyncFunction`. So in a tab the dev server serves each entry as a same-origin script file, or the dev CSP carries a nonce. Run: `script-src 'nonce-a'` blocked an un-nonced injected script and `eval` and ran a nonced one (Chromium, WebKit; [experiment 14](experiments.md)). So the REPL needs a nonce option or a stated CSP requirement.

**Lifetimes.** The session is the root task. `x <- e` opens a child scope owned by `x`, so a server started at the prompt keeps running. `:stop x` and redefinition close it and its dependents, newest first. Tasks share one thread, so a long pure entry stalls that server. Output from background tasks is an event tagged with its owner, not an entry. One writer per session; others fork.

**Where real services come from.** A typed session entry, `session = "Dev.Session"` and `agentSession = "Dev.AgentSession"` in `pynkie.toml`: one effect yielding the record `provide` takes, cleaned up at `:quit`, rebuilt only when it or its dependencies change. No agent entry means fakes and `unimplemented`, never the human's entry.

**Display.** `Debug` output with type; a labelled structural print for own-package types without `Debug`; `<Pkg.Type>` for another package's; foreign values opaque with no getters called; large values truncated with paths (`$3.users[20..]`).

**npm.** `:add pkg` installs into a session overlay under `.pynkie/` and runs the binding generator (ADR 0005, 0014); `--save` runs `pynkie add`. Recheck all entries, since a package can add instances (ADR 0011). A version change restarts the evaluator. Untyped poking is an ordinary library type (`Js.Value`), not a private capability.

**Performance targets** (guesses, unmeasured): warm pure entry p95 under 50 ms; client overhead under 20 ms; recovery of 100 entries under 2 s.

## 4. The agent angle

- **One protocol, small op set:** `open`, `check` (plan only), `eval`, `interrupt`, `bindings`, `inspect`, `fork`, `reload`, `promote`. clojure-mcp keeps its agent profile small https://github.com/bhauman/clojure-mcp; its author also ships a plain CLI nREPL client https://github.com/bhauman/clojure-mcp-light. For Jupyter, datalayer's MCP server exposes code execution and cell editing https://github.com/datalayer/jupyter-mcp-server. No first-party Livebook agent feature was found in its recent release notes; Phoenix users get runtime eval through Tidewave.
- **Replies** are ADR 0015 JSON events with entry id, type, services, status, staleness, session id and revision, so an agent that lost context can ask what is defined, and "session dead" is an explicit error. A dead evaluator is never replaced silently: datalayer's server changed to report a dead kernel, with every variable gone, and to replace it only when opted in https://jupyter-mcp-server.datalayer.tech/releases/. A report says agents may carry on unvalidated when a REPL dies https://www.iwillig.me/agentic-engineering-with-clojure/repl-development.html.
- **Scratch and durable are separate:** marimo's agent mode has a throwaway scratchpad beside the notebook cells https://marimo.io/blog/marimo-pair. Here, `fork` is scratch and `promote` is durable.
- **Missing fake:** use a matching recording (ADR 0038), else refuse before running and name the service and function; ask only when a human is connected; never block a headless agent. Recordings are written only on an approved real call.
- **Values are untrusted data:** file and network strings stay in typed `value` fields, never in diagnostic text.
- **Grants are a guard unless the OS confines the agent.** An agent with a shell can just write a program and `pynkie run` it. Claude Code's docs say its Bash sandbox is not a security boundary, and local MCP servers run outside it https://code.claude.com/docs/en/sandboxing. nREPL is unauthenticated by default https://docs.nrepl.org/nrepl/usage/server.html; Vite's HMR socket once accepted any web page https://github.com/vitejs/vite/security/advisories/GHSA-vg6x-rcgg-rjx6.
- **Measure:** one controlled comparison was found, on optimisation puzzles and not on coding: on its hard split a persistent Python runtime used 18,612 tokens against 67,898 stateless, and a model trained for one runtime did worse in the other https://arxiv.org/abs/2603.01209. Rerun the ADR 0007 experiment with three arms (`check` and `run`; one-shot eval; sessions) and record success, turns and tokens.

## 5. Fit with the ADRs

### Already settled

- No ADR decides a REPL (ADR 0015 lists no command).
- One expression or file evaluates in a command that exits; nothing needs an interactive session; commands and servers are views over the same queries; hole reports; effect record and replay in dev builds (ADR 0007).
- Services are declared, replaceable, with derived `unimplemented`; cleanup is registered in a scope (ADR 0014). Child tasks cannot outlive parents (ADR 0006).
- Fakes ship with services; recording format (ADR 0038). Snapshots and examples (ADR 0040). Counted step budget (ADR 0036).
- `--syntax` order (ADR 0015); either syntax is a view (ADR 0020). An application may declare missing instances (ADR 0011).

### Blocks or needs amending

- **Command (ADR 0015):** `repl` or `session` is a new verb.
- **Project file (ADR 0024):** unknown keys are errors, so `session` and `agentSession` need an amendment.
- **Build modes (ADR 0005):** a session emit mode must change nothing but how code is loaded and when it is stopped.
- **Stopping (ADR 0006):** termination stops mid-step; after a kill, cleanup does not run, against "cleanup always runs".
- **Host permissions:** a service name grants no path or host. Enforcing one needs a new declaration field on foreign implementations (ADR 0028).
- **Replay and secrets:** undecided in ADR 0038. An erased value cannot be replayed; record a reference to its source and stop there if it will not resolve.
- **Step budget, affects tests today (ADR 0036, 0013, 0005):** the budget counts counted calls; tail calls are removed into loops and shallow functions are called natively. So a diverging tail loop may never reach 10,000,000 and would end as "stalled" after 30 seconds. This is an inference from the ADR text. A fix is back-edge checks in test and session builds, dependencies included; cost unmeasured.

## 6. Decisions to grill

### D1. Is there a REPL at all

Options: (a) none: `run`, `test` and editor features; (b) stateless `eval` only; (c) session plus one-shot `eval`.
Recommendation: (c). (b) is already required by ADR 0007; state is what makes services, servers and exploration work.
Evidence: the one study found (section 4) supports state saving tokens, outside coding.
Changes it: the three-arm agent experiment showing no gain and the maintainer not wanting it for people.

### D2. What is primary: prompt or editor

Options: (a) terminal first; (b) editor inline evaluation first, prompt a second client; (c) scratch files with watch lines (Unison).
Recommendation: (b). Requests carry URI, version, unsaved buffer and range; expressions are anchors plus content hash, not sequence numbers. Auto-run only pure entries, under fuel and confinement. (c) is a thin layer on the same protocol.
Changes it: the editor work landing much later than the compiler, which would put (a) first.

### D3. Does a bare `Effect` run

Options: (a) yes, subject to policy; `x <- e` binds, `let x = e` keeps it unrun; (b) no, require `x <- e` or `:run e`.
Recommendation: (a), as GHCi and utop do. The type lets the whole service set be refused before anything runs, which avoids half-done work. One `eval` op serves both.
Changes it: users or agents performing effects by surprise in trials. (b) is safer and matches ADR 0040, where `Effect` examples are not run.

### D4. Default permissions, and what they claim

Options: (a) everything real; (b) human `real`, agent `fake` or `deny` per service; (c) (b) plus an OS sandbox on the evaluator.
Recommendation: (c) for agent and MCP sessions, and report `enforced: types | runtime | os` on every session. Capabilities are fixed at connect; widening happens only at the human's terminal, and the approved hash of the session entry is pinned, since an agent can edit it. A terminal prompt is not proof of a human: a process running as the same user can type into a tmux pane with `send-keys` https://man.openbsd.org/tmux.1, so without OS confinement the approval is reported as a guard. Node's permission model does not protect against malicious code https://nodejs.org/api/permissions.html; Deno grants per path and host https://docs.deno.com/runtime/fundamentals/security/; `sandbox-runtime` wraps any process (beta) https://github.com/anthropic-experimental/sandbox-runtime. Services in one process share the union of permissions.
Run on macOS: a `sandbox-exec` profile and Deno's permissions each refused a secret read, an outside write, a spawn and a connect; `sandbox-exec` is marked deprecated in its man page ([smaller checks](experiments.md)). Linux and Windows were not tried.
Changes it: not wanting to ship confinement; then the docs must say grants guard against accidents only.

### D5. Where state lives

Options: (a) live process, log for recovery; (b) log is the state, each command replays; (c) live heap, no log.
Recommendation: (a). It keeps ADR 0007: sessions are opt-in.
Changes it: replay being fast and complete enough in measurement that a daemon is only a cache.

### D6. What reload does

Options: (a) discard bindings (GHCi); (b) late-bound definition table; (c) recompile dependents, keep values, mark stale; (d) rerun everything reactively.
Recommendation: (c). Pure entries may recompute; effect results come from the log and rerun only on request; running tasks keep old code and are marked stale. A changed type is a new identity (`User#2`), never coerced.
Changes it: re-emit cost being too high on large sessions, which favours (b) at the price of a dev-only call form.

### D7. One reload owner with a dev server

Options: (a) the session loads modules itself; (b) the dev server owns module URLs and the session asks it.
Recommendation: (b), with a nonce option for the page's CSP (section 3). Vite's `ModuleRunner` takes a custom evaluator and module cache https://vite.dev/guide/api-environment-runtimes. In a tab, a dev registry updated by the HMR accept path hands entries the live module; the app publishes service instances for `repl --attach`. Aligns with `bundlers.md` D7.
Changes it: a prototype showing duplicate modules are harmless in (a). String tags survive double loading (ADR 0019); foreign module state does not.

### D8. The protocol

Options: (a) own small protocol with a versioned schema; (b) nREPL; (c) Jupyter.
Recommendation: (a), shaped on nREPL, with a separate interrupt channel, exposed through `pynkie mcp` and the language server; a Jupyter adapter later.
A Jupyter adapter would also reach existing Jupyter MCP servers.
Changes it: existing Clojure-style editor clients being able to drive typed replies without loss.

### D9. Language rules at the prompt

Options: (a) same as a module; (b) relaxed defaults (GHCi turns the monomorphism restriction off https://downloads.haskell.org/ghc/latest/docs/users_guide/exts/monomorphism.html).
Recommendation: (a). Redefinition and shadowing allowed with a notice; a failed entry binds nothing; `<-` values are not generalised; `--in Module` sees private names of the current package; new types and instances allowed, treating the session as an application (ADR 0011). ADR 0010 lists generalising let-bound effects as unproven.
Changes it: ambiguity errors being common in trials.

### D10. Syntax of a prompt with no project

Options: (a) Paren; (b) Curry; (c) detect per entry.
Recommendation: (a) for a TypeScript audience, after the ADR 0015 order, with `:syntax curry`; never (c). The log records each entry's syntax and history shows in either (ADR 0020).
Changes it: Curry becoming the documented default.

### D11. Logs, secrets and version control

Options: (a) memory only; (b) log under `.pynkie/`, not committed, secret services recorded by reference; (c) committed session files.
Recommendation: (b), with `promote` as the only way into the repository.
Changes it: wanting shareable notebooks, which first needs secrets marked by type.

### D12. First slice

Recommendation: the session itself need not be. Decide now what is costly to retrofit: the resume-from-microtask runtime rule, finalizers as data, stable effect-call identity, per-definition hashes, fuel checks (also fixes ADR 0036), and one-shot `eval`.
Changes it: wanting agents to use sessions from the first compiler.

## 7. Only a prototype can answer

1. Termination on Node under real runtime shapes (promises, timers, I/O callbacks, async hooks), and on Deno and Bun. *Run in part ([15](experiments.md)):* `worker.terminate()` per runtime; heap-keeping termination under real shapes, and on Deno and Bun, open.
2. Cost of back-edge fuel checks. *Run in part:* counter placement costs measured on stand-ins; back-edge checks in real output open.
3. Memory and identity under many entries, and under real Vite HMR in a browser; that same-origin script entries run under a strict dev CSP. *Run in part:* Node memory only; nonced scripts ran under a strict CSP; Vite HMR in a browser not attempted.
4. Whether replay identity survives ordinary edits and concurrent branches.
5. How often reload leaves values stale, and recompile time of dependents.
6. Latency targets of section 3.
7. OS confinement of the evaluator on macOS, Linux and Windows. *Run in part:* macOS only; Linux needs a download, Windows a machine.
8. Whether the compiler core builds to Wasm for a playground.
9. The three-arm agent experiment.
10. `breakOnSigint`: *answered* by [experiment 15](experiments.md) (see section 3).
11. Whether a diverging tail loop really escapes the step budget (inference from the ADRs).

## 8. Claims the recommendations rest on

"verified" means checked against the named source on 2027-01-01, and rechecked by a second pass the same day, or by the run named in [experiments.md](experiments.md), for its versions only. Tool facts in sections 2 to 4 that are not listed here were later read as matching passages (not whole pages) at their linked source on 2027-01-01.

| Claim | Source | Status |
|---|---|---|
| ADR contents in sections 3, 5 and 6 (0002, 0005, 0006, 0007, 0010, 0011, 0012, 0013, 0014, 0015, 0019, 0020, 0024, 0028, 0036, 0038, 0040) | `git show origin/main:docs/adr/...` | verified (0008 not rechecked) |
| ADR 0009 decides incremental queries, not per-definition content hashes | ADR 0009 | verified |
| Diverging tail loops escape the step budget | inference from ADR 0005, 0013, 0036; no compiler exists | unverified |
| GHCi runs `IO`, drops bindings on reload, and has the monomorphism restriction off | GHCi guide | verified |
| utop runs `Lwt`/`Async` automatically | utop README | verified |
| Unison watches are hash-cached and cannot do IO | scratch files page | verified |
| ESM cache keyed by URL; query strings load twice; no documented eviction | https://nodejs.org/api/esm.html | verified |
| Scripts retain less than modules | reruns on Node 26.15.1, 2,000 entries: 1.8/8.0 MB, then 1.5/7.6 MB with `data:` URL modules; per reload 2.2 KB script, 7.9 and 8.2 KB modules (measurements) | verified in direction only; another run measured about 40 MB for modules, and `data:` URLs keep the source in the key |
| V8 termination keeps the process for a microtask loop, crashes it for a timer loop, runs no `finally` | own scripts, Node 26.15.1, reproduced on the second pass (`finally` checked in the microtask case); experiment 15 saw the timer crash | verified for that version only |
| `breakOnSigint`: Node misses microtask loops without `afterEvaluate`; Deno exits the process; Bun stops sync loops only | run, experiment 15 | verified for those versions (the earlier "Deno hung" is contradicted) |
| `worker.terminate()` stops runaway code | run, experiment 15 | Node and Deno: all four cases; Bun: timer case only |
| A fuel counter is cheap | run, measurements | 0.57 ns per call in a local or object field; 4.0 ns as a module `let` |
| macOS can confine an evaluator | run, smaller checks | verified for `sandbox-exec` (deprecated) and Deno |
| `node:vm` is not a security mechanism; `breakOnSigint` covers microtasks only with `afterEvaluate` | https://nodejs.org/api/vm.html | verified |
| Node permission model does not protect against malicious code | https://nodejs.org/api/permissions.html | verified |
| Claude Code's Bash sandbox is not a security boundary; local MCP servers run outside it | https://code.claude.com/docs/en/sandboxing | verified |
| Vite `ModuleRunner` takes a custom evaluator; default uses `new AsyncFunction` | https://vite.dev/guide/api-environment-runtimes | verified |
| Deno grants per path and host; `sandbox-runtime` is a beta wrapper for any process | links in D4 | verified |
| nREPL has ids, sessions, output quotas, interrupt and no authentication by default; Jupyter has a control channel | links in sections 2 and 4 | verified |
| A CSP without `'unsafe-eval'` blocks string-to-code evaluation | MDN `script-src`; run, experiment 14 | verified in docs and in Chromium and WebKit |
| MCP elicitation does not prove a human answered | https://modelcontextprotocol.io/specification/2025-06-18/client/elicitation mandates no interaction model | verified (an inference from that) |
| A same-user process can type into a terminal prompt held in tmux | https://man.openbsd.org/tmux.1 `send-keys` | documented; not tried here |
| Agents do better with a REPL | https://arxiv.org/abs/2603.01209 shows token savings for persistent state on puzzles; otherwise anecdotes | unverified for coding agents |
| The Gleam compiler builds to Wasm | https://github.com/gleam-lang/gleam (`compiler-wasm`), https://github.com/gleam-lang/language-tour | verified |
| Pynkie's compiler core can build to Wasm | no compiler exists | unverified |

## Unresolved gaps

- The gap loop hit its round cap; the last answers were not re-criticised.
- Still thin: nREPL sentiment rests mostly on its maintainer; Smalltalk on a few comments and one blog; Livebook agent features on release notes and one search; typed history on one search.
- No independent performance comparison of REPLs was found.
- Not designed: the session log and protocol schemas, the browser platform's session services, and OS confinement on Windows (`sandbox-runtime` documents Windows support with known limitations; not tried here).
